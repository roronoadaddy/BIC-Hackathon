import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "../../../../lib/supabase/admin";
import { createClient } from "../../../../lib/supabase/server";

const AVATAR_BUCKET = "doctor-avatars";
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_AVATAR_BYTES + 64 * 1024;
const IMAGE_TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function jsonError(message, status) {
  return NextResponse.json({ error: message }, { status });
}

function textField(formData, name) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

async function getImageExtension(file) {
  const extension = IMAGE_TYPES.get(file.type);
  if (!extension) return null;

  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isJpeg = file.type === "image/jpeg"
    && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = file.type === "image/png"
    && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
      .every((byte, index) => bytes[index] === byte);
  const isWebp = file.type === "image/webp"
    && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
    && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

  return isJpeg || isPng || isWebp ? extension : null;
}

async function authorizeAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    return { response: jsonError("We could not verify your admin session.", 500) };
  }
  if (!user) {
    return { response: jsonError("Sign in with an admin account to add doctors.", 401) };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return { response: jsonError("We could not verify your admin access.", 500) };
  }
  if (profile?.role !== "admin") {
    return { response: jsonError("Only admins can add doctor profiles.", 403) };
  }

  return { authorized: true };
}

async function cleanup(admin, userId, invited, avatarPath) {
  const errors = [];

  if (avatarPath) {
    try {
      const { error } = await admin.storage.from(AVATAR_BUCKET).remove([avatarPath]);
      if (error) errors.push(`photo cleanup failed: ${error.message}`);
    } catch (error) {
      errors.push(
        `photo cleanup failed: ${error instanceof Error ? error.message : "storage unavailable"}`,
      );
    }
  }

  if (invited && userId) {
    try {
      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error) errors.push(`invite cleanup failed: ${error.message}`);
    } catch (error) {
      errors.push(
        `invite cleanup failed: ${error instanceof Error ? error.message : "auth service unavailable"}`,
      );
    }
  }

  return errors;
}

export async function POST(request) {
  const requestOrigin = request.headers.get("origin");
  if (!requestOrigin || requestOrigin !== new URL(request.url).origin) {
    return jsonError("This request must come from the MediBridge admin page.", 403);
  }

  let authorization;
  try {
    authorization = await authorizeAdmin();
  } catch {
    return jsonError("We could not verify your admin session.", 500);
  }
  if (authorization.response) return authorization.response;

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return jsonError("The upload is too large. Doctor photos must be 5 MB or smaller.", 413);
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("The doctor form could not be read. Please try again.", 400);
  }

  const email = textField(formData, "email").toLowerCase();
  const fullName = textField(formData, "fullName");
  const city = textField(formData, "city");
  const specialty = textField(formData, "specialty");
  const place = textField(formData, "place");
  const qualifications = textField(formData, "qualifications");
  const keywords = textField(formData, "keywords");
  const bio = textField(formData, "bio");
  const yearsValue = textField(formData, "years");
  const years = Number(yearsValue);
  const weekdaysRaw = formData.getAll("weekdays");
  const weekdays = weekdaysRaw.map((value) => Number(value));
  const photoValue = formData.get("photo");
  const photo = photoValue instanceof File && photoValue.size > 0 ? photoValue : null;
  const accepting = formData.get("accepting") === "on";
  const approved = formData.get("approved") === "on";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return jsonError("Enter a valid doctor email address.", 400);
  }
  if (fullName.length < 2 || fullName.length > 100) {
    return jsonError("Enter a name between 2 and 100 characters.", 400);
  }
  if (!city || city.length > 100) {
    return jsonError("Enter a city or municipality (up to 100 characters).", 400);
  }
  if (!specialty || specialty.length > 100) {
    return jsonError("Enter a specialty (up to 100 characters).", 400);
  }
  if (!place || place.length > 180) {
    return jsonError("Enter a workplace or practice location (up to 180 characters).", 400);
  }
  if (!qualifications || qualifications.length > 240) {
    return jsonError("Enter qualifications (up to 240 characters).", 400);
  }
  if (!/^\d+$/.test(yearsValue) || !Number.isSafeInteger(years) || years < 0 || years > 80) {
    return jsonError("Enter years of experience between 0 and 80.", 400);
  }
  if (keywords.length > 300 || bio.length > 1500) {
    return jsonError("Shorten the search terms or biography and try again.", 400);
  }
  if (
    weekdaysRaw.length === 0
    || weekdaysRaw.some((value) => typeof value !== "string" || !/^[0-6]$/.test(value))
    || new Set(weekdays).size !== weekdays.length
  ) {
    return jsonError("Select at least one valid availability day.", 400);
  }
  if (photoValue !== null && typeof photoValue !== "string" && !(photoValue instanceof File)) {
    return jsonError("Choose a valid image file.", 400);
  }
  if (photo && photo.size > MAX_AVATAR_BYTES) {
    return jsonError("Doctor photos must be 5 MB or smaller.", 413);
  }

  let extension = null;
  if (photo) {
    extension = await getImageExtension(photo);
    if (!extension) {
      return jsonError("Use a valid JPEG, PNG, or WebP photo.", 400);
    }
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch (error) {
    return jsonError(
      error instanceof Error ? error.message : "The server admin client is not configured.",
      503,
    );
  }

  let lookupResult;
  try {
    lookupResult = await admin.rpc("admin_find_auth_user_id", { target_email: email });
  } catch (error) {
    return jsonError(
      `Could not check for an existing account: ${
        error instanceof Error ? error.message : "database unavailable"
      }`,
      502,
    );
  }
  const { data: existingUserId, error: lookupError } = lookupResult;
  if (lookupError) {
    return jsonError(`Could not check for an existing account: ${lookupError.message}`, 500);
  }

  let userId = existingUserId;
  let invitationSent = false;
  let previousAvatarPath = null;

  if (userId) {
    const { data: existingProfile, error: existingProfileError } = await admin
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();

    if (existingProfileError) {
      console.error("Doctor onboarding could not read the existing profile role.", {
        code: existingProfileError.code,
        message: existingProfileError.message,
      });
      return jsonError(
        `Could not verify the existing account's role: ${existingProfileError.message}`,
        500,
      );
    }
    if (existingProfile?.role === "patient") {
      return jsonError(
        "This email belongs to a patient account. Use a separate email for a doctor account; patient records cannot be converted.",
        409,
      );
    }
    if (["admin", "emergency"].includes(existingProfile?.role)) {
      return jsonError(
        "An admin or emergency account cannot be converted into a doctor.",
        409,
      );
    }
    if (existingProfile?.role !== "doctor") {
      return jsonError("This account has no usable doctor profile.", 409);
    }

    const { data: existingDoctor, error: existingDoctorError } = await admin
      .from("doctors")
      .select("avatar_path")
      .eq("id", userId)
      .maybeSingle();

    if (existingDoctorError) {
      console.error("Doctor onboarding could not read the existing doctor profile.", {
        code: existingDoctorError.code,
        message: existingDoctorError.message,
      });
      return jsonError(
        `Could not verify the existing doctor profile: ${existingDoctorError.message}`,
        500,
      );
    }
    previousAvatarPath = existingDoctor?.avatar_path ?? null;
  } else {
    const redirectTo = new URL("/auth/callback", request.url);
    redirectTo.searchParams.set("next", "/set-password");
    let inviteResult;
    try {
      inviteResult = await admin.auth.admin.inviteUserByEmail(email, {
        data: { full_name: fullName },
        redirectTo: redirectTo.toString(),
      });
    } catch (error) {
      return jsonError(
        `Could not send the doctor invitation: ${
          error instanceof Error ? error.message : "auth service unavailable"
        }`,
        502,
      );
    }
    const { data, error } = inviteResult;

    if (error) {
      const status = error.code === "email_exists" ? 409 : 502;
      return jsonError(`Could not send the doctor invitation: ${error.message}`, status);
    }
    if (!data.user?.id) {
      return jsonError("Supabase did not return the invited account. Please try again.", 502);
    }

    userId = data.user.id;
    invitationSent = true;
  }

  const avatarPath = photo ? `${userId}/${randomUUID()}.${extension}` : null;

  if (photo) {
    let uploadError;
    try {
      const result = await admin.storage.from(AVATAR_BUCKET).upload(avatarPath, photo, {
        cacheControl: "31536000",
        contentType: photo.type,
        upsert: false,
      });
      uploadError = result.error;
    } catch (error) {
      uploadError = error instanceof Error ? error : new Error("Storage service unavailable.");
    }

    if (uploadError) {
      const cleanupErrors = await cleanup(admin, userId, invitationSent, avatarPath);
      return jsonError(
        `The photo could not be uploaded: ${uploadError.message}${
          cleanupErrors.length ? `; ${cleanupErrors.join("; ")}` : ""
        }`,
        500,
      );
    }
  }

  let createResult;
  try {
    createResult = await admin.rpc("admin_create_invited_doctor", {
      target_user_id: userId,
      doctor_is_invited: invitationSent,
      doctor_name: fullName,
      doctor_city: city,
      doctor_specialty: specialty,
      doctor_place: place,
      doctor_years: years,
      doctor_keywords: keywords,
      doctor_qualifications: qualifications,
      doctor_bio: bio,
      doctor_weekdays: weekdays,
      doctor_accepting: accepting,
      doctor_approved: approved,
      doctor_avatar_path: avatarPath,
    });
  } catch (error) {
    const cleanupErrors = await cleanup(admin, userId, invitationSent, avatarPath);
    return jsonError(
      `Doctor profile setup failed: ${
        error instanceof Error ? error.message : "database unavailable"
      }${cleanupErrors.length ? ` Cleanup issue: ${cleanupErrors.join("; ")}` : ""}`,
      502,
    );
  }
  const { data: created, error: createError } = createResult;

  if (createError || created !== true) {
    const cleanupErrors = await cleanup(admin, userId, invitationSent, avatarPath);
    const reason = createError?.message ?? "The doctor profile was not saved.";
    return jsonError(
      `${reason}${
        invitationSent
          ? " The new account invitation was invalidated if cleanup succeeded."
          : ""
      }${cleanupErrors.length ? ` Cleanup issue: ${cleanupErrors.join("; ")}` : ""}`,
      500,
    );
  }

  let photoNotice = "";
  if (avatarPath && previousAvatarPath && previousAvatarPath !== avatarPath) {
    try {
      const { error } = await admin.storage
        .from(AVATAR_BUCKET)
        .remove([previousAvatarPath]);
      if (error) photoNotice = " The new photo is active, but the previous file could not be removed.";
    } catch {
      photoNotice = " The new photo is active, but the previous file could not be removed.";
    }
  }

  return NextResponse.json(
    {
      doctorId: userId,
      invitationSent,
      message: `${
        invitationSent
          ? "Doctor profile created and invitation sent."
          : "Existing account linked or updated; no invitation was sent."
      }${photoNotice}`,
    },
    { status: 201 },
  );
}
