import RoleShell from "../../components/layouts/role-shell";
import { navigation } from "../../constants/navigation";

export default function EmergencyLayout({ children }) {
  return <RoleShell section={navigation.emergency}>{children}</RoleShell>;
}
