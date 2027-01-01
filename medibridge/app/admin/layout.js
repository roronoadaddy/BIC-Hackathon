import RoleShell from "../../components/layouts/role-shell";
import { navigation } from "../../constants/navigation";

export default function AdminLayout({ children }) {
  return <RoleShell section={navigation.admin}>{children}</RoleShell>;
}
