import BookAppointment from "../../../../../features/doctors/book-appointment";
import { DEMO_DOCTORS } from "../../../../../constants/demo-data";

// Same as the profile page: every part of the page needs the id.
export const instant = false;

export async function generateMetadata({ params }) {
  const { id } = await params;
  const doctor = DEMO_DOCTORS[Number(id)];

  return { title: doctor ? `Book with ${doctor.name}` : "Book an appointment" };
}

export default async function BookAppointmentPage({ params }) {
  const { id } = await params;

  return <BookAppointment doctorId={Number(id)} />;
}
