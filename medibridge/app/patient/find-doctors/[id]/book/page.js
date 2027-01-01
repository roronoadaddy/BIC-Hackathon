import BookAppointment from "../../../../../features/doctors/book-appointment";
import { createClient } from "../../../../../lib/supabase/server";

// Same as the profile page: every part of the page needs the id.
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
    // No credentials, or an id that is not a doctor.
    return "";
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const name = await findDoctorName(id);

  return { title: name ? `Book with ${name}` : "Book an appointment" };
}

export default async function BookAppointmentPage({ params }) {
  const { id } = await params;

  return <BookAppointment doctorId={id} />;
}
