import ExplainReport from "../../../features/reports/explain-report";

export const metadata = {
  title: "Reports & prescriptions",
};

export default function PatientPrescriptionsPage() {
  return <ExplainReport kind="prescription" />;
}
