import RoleLayout from "../../components/layouts/role-layout";
import { navigation } from "../../constants/navigation";

export default function EmergencyLayout({ children }) {
  return (
    <RoleLayout role="Emergency services" navigation={navigation.emergency}>
      {children}
    </RoleLayout>
  );
}
