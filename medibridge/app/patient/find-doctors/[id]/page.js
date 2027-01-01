import DoctorProfile from "../../../../features/doctors/doctor-profile";
import { createClient } from "../../../../lib/supabase/server";

// This page renders one doctor, so everything in it depends on the id: there is
// no shared shell for a prefetch to reuse. See next/dist/docs/messages/instant-shell-url-data.md.
export const instant = false;

async function findDoctorName(id) {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("doctors")
      .select("profiles(full_name)")
      .eq("id", id)
      .maybeSingle();

    return data?.profiles?.full_name ?? "";
  } catch {
    // No credentials, or an id that is not a doctor: the page falls back to a
    // plain title and shows its own not-found state.
    return "";
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;

  return { title: (await findDoctorName(id)) || "Doctor profile" };
}

export default async function DoctorProfilePage({ params }) {
  const { id } = await params;

  return <DoctorProfile doctorId={id} />;
}
