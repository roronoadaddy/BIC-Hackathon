import RoleLayout from "../../components/layouts/role-layout";
import { navigation } from "../../constants/navigation";

export default function AdminLayout({ children }) {
  return (
    <RoleLayout role="Admin" navigation={navigation.admin}>
      {children}
    </RoleLayout>
  );
}
