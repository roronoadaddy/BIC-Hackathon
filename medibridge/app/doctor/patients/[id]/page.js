import PatientDetail from "../../../../features/patients/patient-detail";

export const instant = false;
export const metadata = { title: "Patient record" };

export default async function DoctorPatientDetailPage({ params }) {
  const { id } = await params;

  return <PatientDetail patientId={id} />;
}
