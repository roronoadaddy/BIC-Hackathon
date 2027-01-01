import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { DOCTOR_AVATAR_BUCKET } from "../../../../constants/workspace";
import {
  getDoctorAvatarExtension,
  MAX_DOCTOR_AVATAR_BYTES,
} from "../../../../lib/doctor-avatars";
import { createAdminClient } from "../../../../lib/supabase/admin";
import { createClient } from "../../../../lib/supabase/server";

const MAX_REQUEST_BYTES = MAX_DOCTOR_AVATAR_BYTES + 64 * 1024;

function jsonError(message, status) {
  return NextResponse.json({ error: message }, { status });
}

async function removeAvatar(admin, path) {
  const { error } = await admin.storage.from(DOCTOR_AVATAR_BUCKET).remove([path]);
  return error?.message ?? "";
}

export async function POST(request) {
  const requestOrigin = request.headers.get("origin");
  if (!requestOrigin || requestOrigin !== new URL(request.url).origin) {
    return jsonError("This request must come from the MediBridge doctor profile.", 403);
  }

  const supabase = createClient(request);
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    return jsonError("We could not verify your doctor session.", 500);
  }
  if (!user) {
    return jsonError("Sign in with a doctor account to update your photo.", 401);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return jsonError("We could not verify your doctor account.", 500);
  }
  if (profile?.role !== "doctor") {
    return jsonError("Only doctors can update a public doctor photo.", 403);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return jsonError("The upload is too large. Doctor photos must be 5 MB or smaller.", 413);
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("The photo upload could not be read. Please try again.", 400);
  }

  const photoValue = formData.get("photo");
  if (!(photoValue instanceof File) || photoValue.size === 0) {
    return jsonError("Choose a photo to upload.", 400);
  }
  if (photoValue.size > MAX_DOCTOR_AVATAR_BYTES) {
    return jsonError("Doctor photos must be 5 MB or smaller.", 413);
  }

  const extension = await getDoctorAvatarExtension(photoValue);
  if (!extension) {
    return jsonError("Use a valid JPEG, PNG or WebP photo.", 400);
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

  const { data: doctor, error: doctorError } = await admin
    .from("doctors")
    .select("avatar_path")
    .eq("id", user.id)
    .maybeSingle();

  if (doctorError) {
    return jsonError(`We could not load your doctor profile: ${doctorError.message}`, 500);
  }
  if (!doctor) {
    return jsonError("Your doctor profile could not be found.", 404);
  }

  const avatarPath = `${user.id}/${randomUUID()}.${extension}`;
  const { error: uploadError } = await admin.storage
    .from(DOCTOR_AVATAR_BUCKET)
    .upload(avatarPath, photoValue, {
      cacheControl: "0",
      contentType: photoValue.type,
      upsert: false,
    });

  if (uploadError) {
    return jsonError(`The photo could not be uploaded: ${uploadError.message}`, 500);
  }

  const { data: updatedDoctor, error: updateError } = await admin
    .from("doctors")
    .update({ avatar_path: avatarPath })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (updateError || !updatedDoctor) {
    let cleanupNotice = "";
    try {
      const cleanupError = await removeAvatar(admin, avatarPath);
      if (cleanupError) cleanupNotice = ` Uploaded file cleanup failed: ${cleanupError}`;
    } catch (error) {
      cleanupNotice = ` Uploaded file cleanup failed: ${
        error instanceof Error ? error.message : "storage unavailable"
      }`;
    }
    return jsonError(
      `The photo could not be saved to your doctor profile: ${
        updateError?.message ?? "doctor profile not found"
      }.${cleanupNotice}`,
      500,
    );
  }

  let notice = "Profile photo updated. It is now used on your public doctor profile.";
  const previousAvatarPath = doctor.avatar_path;
  if (
    previousAvatarPath
    && previousAvatarPath !== avatarPath
    && previousAvatarPath.startsWith(`${user.id}/`)
  ) {
    try {
      const cleanupError = await removeAvatar(admin, previousAvatarPath);
      if (cleanupError) notice += " The previous photo could not be removed from storage.";
    } catch {
      notice += " The previous photo could not be removed from storage.";
    }
  }

  return NextResponse.json({ message: notice });
}
