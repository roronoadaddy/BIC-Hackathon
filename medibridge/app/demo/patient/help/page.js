import DemoShell from "../../../../components/demo/demo-shell";
import HelpSupport from "../../../../components/shared/help-support";

export const metadata = { title: "Patient demo help" };

export default function PatientDemoHelpPage() {
  return <DemoShell accountName="Anisha Rai" section="patient"><HelpSupport dashboardHref="/demo/patient" /></DemoShell>;
}
