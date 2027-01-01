import RoleShell from "../../components/layouts/role-shell";
import { navigation } from "../../constants/navigation";

export default function DoctorLayout({ children }) {
  return <RoleShell section={navigation.doctor}>{children}</RoleShell>;
}
