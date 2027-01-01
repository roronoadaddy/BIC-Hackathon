import { Heading } from "../../../components/ui/primitives";
import DoctorList from "./doctor-list";

export const metadata = {
  title: "Doctors",
};

export default function AdminDoctorsPage() {
  return (
    <>
      <Heading title="Doctors">Provider accounts and verification.</Heading>
      <DoctorList />
    </>
  );
}
