import DoctorProfile from "../../../../features/doctors/doctor-profile";
import { DEMO_DOCTORS } from "../../../../constants/demo-data";

// This page renders one doctor, so everything in it depends on the id: there is no
// shared shell for a prefetch to reuse. See next/dist/docs/messages/instant-shell-url-data.md.
export const instant = false;

export async function generateMetadata({ params }) {
  const { id } = await params;
  const doctor = DEMO_DOCTORS[Number(id)];

  return { title: doctor ? doctor.name : "Doctor profile" };
}

export default async function DoctorProfilePage({ params }) {
  const { id } = await params;

  return <DoctorProfile doctorId={Number(id)} />;
}
