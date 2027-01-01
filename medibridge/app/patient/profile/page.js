import ProfileForm from "../../../features/profile/profile-form";

export const metadata = {
  title: "Profile",
};

export default function PatientProfilePage() {
  return <ProfileForm viewer="patient" />;
}
