import DoctorProfile from "../../../../features/doctors/doctor-profile";

export const instant = false;
export const metadata = { title: "Doctor profile" };

export default async function DoctorProfilePage({ params }) {
  const { id } = await params;

  return <DoctorProfile doctorId={id} />;
}
