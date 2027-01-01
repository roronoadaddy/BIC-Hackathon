import { Badge, Heading, card } from "../../../components/ui/primitives";

export const metadata = {
  title: "Users",
};

export default function AdminUsersPage() {
  return (
    <>
      <Heading title="Users">User management for the platform.</Heading>
      <section className={`${card} grid max-w-2xl gap-3 p-5`}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-extrabold">Waiting on data</h2>
          <Badge tone="neutral">Demo only</Badge>
        </div>
        <p className="text-muted">
          This screen will list patient and doctor accounts when the platform data source is
          connected. No user records are stored in this prototype.
        </p>
      </section>
    </>
  );
}
