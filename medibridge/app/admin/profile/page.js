import ProfileForm from "../../../features/profile/profile-form";

export const metadata = { title: "Your profile" };

export default function AdminProfilePage() {
  return <ProfileForm viewer="admin" />;
}
