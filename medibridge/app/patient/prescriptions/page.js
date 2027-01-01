import ExplainReport from "../../../features/reports/explain-report";

export const metadata = {
  title: "Explain a prescription",
};

export default function PatientPrescriptionsPage() {
  return <ExplainReport kind="prescription" />;
}
