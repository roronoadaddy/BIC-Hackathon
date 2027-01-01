import PatientDetail from "../../../../features/patients/patient-detail";
import { createClient } from "../../../../lib/supabase/server";

// Same as the doctor profile page: every part of the page needs the id.
export const instant = false;

async function findPatientName(id) {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", id)
      .maybeSingle();

    return data?.full_name ?? "";
  } catch {
    // No credentials, an id that is not a profile, or a patient this doctor
    // cannot see: the page falls back to a plain title.
    return "";
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;

  return { title: (await findPatientName(id)) || "Patient record" };
}

export default async function DoctorPatientDetailPage({ params }) {
  const { id } = await params;

  return <PatientDetail patientId={id} />;
}
