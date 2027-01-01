import PersonalizationPanel from "../../../../components/personalization/personalization-panel";
import DemoShell from "../../../../components/demo/demo-shell";
import { Heading } from "../../../../components/ui/primitives";

export default function DoctorDemoPersonalizationPage() {
  return (
    <DemoShell accountName="Dr. P. Shrestha" section="doctor">
      <Heading title="Personalization">Try themes, typography and motion settings for this fictional account.</Heading>
      <PersonalizationPanel demo />
    </DemoShell>
  );
}
