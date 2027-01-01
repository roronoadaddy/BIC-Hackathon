import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import PublicDoctorDirectory from "../../components/ui/public-doctor-directory";
import { DOCTOR_AVATAR_BUCKET } from "../../constants/workspace";
import { publicMetadata } from "../../lib/seo";
import { getSupabaseCredentials } from "../../lib/supabase/env";

export const metadata = publicMetadata(
  "/doctors",
  "Doctor Directory in Nepal by Specialty and City",
  "Search MediBridge’s approved doctor profiles by name, specialty or city. Compare qualifications, practice locations and available days before booking a visit.",
);

async function Directory() {
  await connection();
  let doctors = null;
  try {
    // Public RPC only. Never send session cookies or cache withdrawn listings.
    const { url, key } = getSupabaseCredentials();
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (url, init) => fetch(url, { ...init, cache: "no-store" }) },
    });
    const { data, error } = await client.rpc("public_doctor_directory", {}, { get: true })
      .abortSignal(AbortSignal.timeout(8000));
    if (error || !Array.isArray(data)) throw new Error();
    const avatars = client.storage.from(DOCTOR_AVATAR_BUCKET);
    doctors = data.map(({
      id, full_name, city, specialty, place, years, keywords, accepting, weekdays,
      qualifications, bio, avatar_path,
    }) => ({
      id, full_name, city, specialty, place, years, keywords, accepting, weekdays,
      qualifications, bio, approved: true,
      avatarUrl: avatar_path ? avatars.getPublicUrl(avatar_path).data.publicUrl : null,
    }));
  } catch {
    // Keep provider diagnostics and connection details out of public HTML.
  }
  return <PublicDoctorDirectory doctors={doctors} />;
}

export default function PublicDoctorsPage() {
  return (
    <Suspense fallback={<PublicDoctorDirectory />}>
      <Directory />
    </Suspense>
  );
}
