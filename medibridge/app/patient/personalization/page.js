import PersonalizationPanel from "../../../components/personalization/personalization-panel";
import { Heading } from "../../../components/ui/primitives";

export const metadata = { title: "Personalization" };

export default function PatientPersonalizationPage() {
  return (
    <>
      <Heading title="Personalization">Adjust the look and feel of your MediBridge workspace.</Heading>
      <PersonalizationPanel />
    </>
  );
}
