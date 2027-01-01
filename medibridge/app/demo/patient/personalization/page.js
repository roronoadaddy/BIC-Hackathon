import PersonalizationPanel from "../../../../components/personalization/personalization-panel";
import DemoShell from "../../../../components/demo/demo-shell";
import { Heading } from "../../../../components/ui/primitives";

export default function PatientDemoPersonalizationPage() {
  return (
    <DemoShell accountName="Anisha Rai" section="patient">
      <Heading title="Personalization">Try themes, typography and motion settings for this fictional account.</Heading>
      <PersonalizationPanel demo />
    </DemoShell>
  );
}
