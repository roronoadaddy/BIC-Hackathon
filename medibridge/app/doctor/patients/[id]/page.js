import PatientDetail from "../../../../features/patients/patient-detail";

export const instant = false;
export const metadata = { title: "Patient record" };

export default function DoctorPatientDetailPage() {
  return <PatientDetail />;
}
