import { Heading } from "../../../components/ui/primitives";
import DoctorList from "./doctor-list";

export const metadata = {
  title: "Doctors",
};

export default function AdminDoctorsPage() {
  return (
    <>
      <Heading title="Doctors">
        Invite doctors, complete their professional profiles and manage public listings.
      </Heading>
      <DoctorList />
    </>
  );
}
