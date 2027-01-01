import { readForm, RequestError, sameOrigin } from "../../../../lib/request";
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
  return Boolean(error);
}

export async function POST(request) {
  if (!sameOrigin(request)) {
    return jsonError("This request must come from the MediBridge doctor profile.", 403);
  }

  try {
    return await updateAvatar(request);
  } catch {
    return jsonError("Could not confirm the upload. Reload your profile before retrying.", 503);
  }
}

async function updateAvatar(request) {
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

  let formData;
  try {
    formData = await readForm(request, MAX_REQUEST_BYTES);
  } catch (error) {
    if (error instanceof RequestError && error.status === 413) {
      return jsonError("The upload is too large. Doctor photos must be 5 MB or smaller.", 413);
    }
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
  } catch {
    return jsonError("Photo uploads are not configured.", 503);
  }

  const { data: doctor, error: doctorError } = await admin
    .from("doctors")
    .select("avatar_path")
    .eq("id", user.id)
    .maybeSingle();

  if (doctorError) {
    return jsonError("We could not load your doctor profile.", 500);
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
    return jsonError("The photo could not be uploaded. Please try again.", 500);
  }

  const update = admin
    .from("doctors")
    .update({ avatar_path: avatarPath })
    .eq("id", user.id);
  // Only replace the version we read, even when two tabs upload together.
  const { data: updatedDoctor, error: updateError, status } = await (doctor.avatar_path
    ? update.eq("avatar_path", doctor.avatar_path)
    : update.is("avatar_path", null))
    .select("id")
    .maybeSingle();

  if (updateError && (!status || status >= 500)) {
    return jsonError("Could not confirm the upload. Reload your profile before retrying.", 502);
  }
  if (updateError || !updatedDoctor) {
    const failed = await removeAvatar(admin, avatarPath).catch(() => true);
    const reason = updateError ? "Could not save the photo." : "Your profile changed. Reload and try again.";
    return jsonError(failed ? reason + " Photo cleanup failed." : reason, updateError ? 500 : 409);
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
