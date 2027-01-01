import PatientDetail from "../../../../features/patients/patient-detail";

// Same as the doctor profile page: every part of the page needs the id.
export const instant = false;

export async function generateMetadata({ params }) {
  const { id } = await params;

  return { title: decodeURIComponent(id) };
}

export default async function DoctorPatientDetailPage({ params }) {
  const { id } = await params;

  return <PatientDetail patientName={decodeURIComponent(id)} />;
}
