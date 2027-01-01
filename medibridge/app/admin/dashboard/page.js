import { Badge, Heading, Tile, card } from "../../../components/ui/primitives";

export const metadata = {
  title: "Administration",
};

export default function AdminDashboardPage() {
  return (
    <>
      <Heading title="Administration">
        Manage platform users, providers and operations.
      </Heading>
      <section className={`${card} grid max-w-2xl gap-4 p-5`}>
        <Tile icon="shield" tone="bg-[#d6faf2]" />
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-extrabold">Not connected</h2>
          <Badge tone="neutral">Demo only</Badge>
        </div>
        <p className="text-muted">
          User and provider management needs the platform data source. Until then the demo
          workspaces under Patient and Doctor are the ones with sample data.
        </p>
      </section>
    </>
  );
}
