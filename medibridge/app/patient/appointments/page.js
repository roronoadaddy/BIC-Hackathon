import AppointmentsView from "../../../features/appointments/appointments-view";

export const metadata = {
  title: "Appointments",
};

export default function PatientAppointmentsPage() {
  return <AppointmentsView viewer="patient" />;
}
