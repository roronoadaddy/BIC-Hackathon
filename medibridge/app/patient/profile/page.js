import ProfileForm from "../../../features/profile/profile-form";

export const metadata = {
  title: "Settings",
};

export default function PatientProfilePage() {
  return <ProfileForm viewer="patient" />;
}
