import BookAppointment from "../../../../../features/doctors/book-appointment";

export const instant = false;
export const metadata = { title: "Book an appointment" };

export default async function BookAppointmentPage({ params }) {
  const { id } = await params;

  return <BookAppointment doctorId={id} />;
}
