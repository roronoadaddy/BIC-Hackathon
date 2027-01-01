"use client";

import { useState } from "react";
import { Badge, Button, Empty, card } from "../../../components/ui/primitives";
import { usePortal } from "../../../components/providers/portal-store";

export default function DoctorList() {
  const { doctors, approveDoctor } = usePortal();
  const [updatingId, setUpdatingId] = useState(null);

  async function toggleApproval(doctor) {
    setUpdatingId(doctor.id);
    await approveDoctor(doctor.id, !doctor.approved);
    setUpdatingId(null);
  }

  if (doctors.length === 0) {
    return <Empty>No doctor profiles found.</Empty>;
  }

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {doctors.map((doctor) => (
        <section className={`${card} grid gap-3 p-5`} key={doctor.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">{doctor.name}</h2>
              <p className="text-muted">{doctor.specialty}</p>
              <p className="mt-1 text-sm text-muted">{doctor.place}</p>
            </div>
            <Badge tone={doctor.approved ? "mint" : "rose"}>
              {doctor.approved ? "Approved" : "Needs approval"}
            </Badge>
          </div>
          <Button
            disabled={updatingId === doctor.id}
            kind={doctor.approved ? "outline" : "primary"}
            onClick={() => toggleApproval(doctor)}
          >
            {updatingId === doctor.id
              ? "Saving…"
              : doctor.approved
                ? "Revoke approval"
                : "Approve doctor"}
          </Button>
        </section>
      ))}
    </div>
  );
}
