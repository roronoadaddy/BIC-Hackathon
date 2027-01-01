import RoleLayout from "../../components/layouts/role-layout";
import { navigation } from "../../constants/navigation";

export default function DoctorLayout({ children }) {
  return (
    <RoleLayout role="Doctor" navigation={navigation.doctor}>
      {children}
    </RoleLayout>
  );
}
