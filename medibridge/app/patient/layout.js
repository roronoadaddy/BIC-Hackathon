import RoleShell from "../../components/layouts/role-shell";
import { navigation } from "../../constants/navigation";

export default function PatientLayout({ children }) {
  return <RoleShell section={navigation.patient}>{children}</RoleShell>;
}
