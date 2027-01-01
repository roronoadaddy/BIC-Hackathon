"use client";

import { Badge, Tile, card } from "../../../components/ui/primitives";
import { usePortal } from "../../../components/providers/portal-store";

export default function AdminOverview() {
  const { profiles, doctors } = usePortal();
  const stats = [
    { label: "User profiles", count: profiles.length, icon: "users" },
    {
      label: "Approved doctors",
      count: doctors.filter((doctor) => doctor.approved).length,
      icon: "doctors",
    },
    {
      label: "Awaiting approval",
      count: doctors.filter((doctor) => !doctor.approved).length,
      icon: "clock",
    },
    {
      label: "Emergency staff",
      count: profiles.filter((profile) => profile.role === "emergency").length,
      icon: "ambulance",
    },
  ];

  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        <h2 className="text-lg font-extrabold">Platform overview</h2>
        <Badge tone="blue">Live data</Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <section className={`${card} p-5`} key={stat.label}>
            <Tile icon={stat.icon} />
            <p className="mt-3 font-bold text-muted">{stat.label}</p>
            <p className="text-3xl font-extrabold">{stat.count}</p>
          </section>
        ))}
      </div>
    </>
  );
}
