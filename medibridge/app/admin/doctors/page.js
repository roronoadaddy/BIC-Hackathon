import { Badge, Heading, card } from "../../../components/ui/primitives";

export const metadata = {
  title: "Doctors",
};

export default function AdminDoctorsPage() {
  return (
    <>
      <Heading title="Doctors">Provider accounts and verification.</Heading>
      <section className={`${card} grid max-w-2xl gap-3 p-5`}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-extrabold">Waiting on data</h2>
          <Badge tone="neutral">Demo only</Badge>
        </div>
        <p className="text-muted">
          Review and manage provider accounts when the platform data source is connected. The
          doctor demo workspace uses fictional provider profiles.
        </p>
      </section>
    </>
  );
}
