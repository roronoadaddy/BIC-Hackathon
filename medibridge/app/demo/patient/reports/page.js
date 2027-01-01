import DemoShell from "../../../../components/demo/demo-shell";
import DocumentWorkspace from "../../../../features/reports/document-workspace";

export const metadata = { title: "Reports & prescriptions demo" };

export default function PatientDocumentsDemoPage() {
  return (
    <DemoShell accountName="Anisha Rai" section="patient">
      <DocumentWorkspace />
    </DemoShell>
  );
}
