import DemoShell from "../../../../components/demo/demo-shell";
import HelpSupport from "../../../../components/shared/help-support";

export const metadata = { title: "Doctor demo help" };

export default function DoctorDemoHelpPage() {
  return <DemoShell accountName="Dr. P. Shrestha" section="doctor"><HelpSupport dashboardHref="/demo/doctor" /></DemoShell>;
}
