import DemoShell from "../../../../components/demo/demo-shell";
import { DemoSettings } from "../../../../features/profile/settings";

export const metadata = { title: "Demo settings" };

export default function DemoSettingsPage() {
  return (
    <DemoShell accountName="Anisha Rai" section="patient">
      <DemoSettings />
    </DemoShell>
  );
}
