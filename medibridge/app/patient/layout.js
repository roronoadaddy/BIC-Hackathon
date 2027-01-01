import RoleLayout from "../../components/layouts/role-layout";
import { navigation } from "../../constants/navigation";

export default function PatientLayout({ children }) {
  return (
    <RoleLayout role="Patient" navigation={navigation.patient}>
      {children}
    </RoleLayout>
  );
}
