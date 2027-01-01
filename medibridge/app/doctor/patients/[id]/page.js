import PageOverview from "../../../../components/shared/page-overview";

export default async function DoctorPatientPage({ params }) {
  const { id } = await params;

  return (
    <PageOverview
      eyebrow="Patient record"
      title={`Patient ${id}`}
      description="Patient details will be available here when records are connected."
    />
  );
}
