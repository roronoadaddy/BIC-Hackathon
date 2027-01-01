"use client";

import { useState } from "react";
import { AppointmentCard } from "../../components/shared/appointment-card";
import { Button, Empty, Heading, card } from "../../components/ui/primitives";
import { useDemo } from "../../components/providers/demo-store";

const filters = ["All", "Pending", "Confirmed", "Declined", "Cancelled"];

export default function AppointmentsView({ viewer }) {
  const { appointments, patient } = useDemo();
  const [filter, setFilter] = useState("All");
  const isDoctor = viewer === "doctor";
  const mine = isDoctor
    ? appointments.filter((item) => item.doctor === 0)
    : appointments.filter((item) => item.patient === patient);
  const shown = mine.filter((item) => filter === "All" || item.status === filter);

  return (
    <>
      <Heading title="Appointments">
        {isDoctor
          ? "Review requests and manage scheduled visits."
          : "Track booking requests and confirmed visits."}
      </Heading>
      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((option) => (
          <button
            aria-pressed={filter === option}
            className={`${card} min-h-11 px-3 font-bold aria-pressed:bg-mist`}
            key={option}
            onClick={() => setFilter(option)}
            type="button"
          >
            {option}{" "}
            <span className="text-muted">
              ({mine.filter((item) => option === "All" || item.status === option).length})
            </span>
          </button>
        ))}
      </div>
      {shown.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {shown.map((appointment) => (
            <AppointmentCard
              appointment={appointment}
              key={appointment.id}
              viewer={viewer}
            />
          ))}
        </div>
      ) : (
        <Empty>
          No {filter === "All" ? "" : `${filter.toLowerCase()} `}appointments to show.
        </Empty>
      )}
      {!isDoctor && (
        <div className="mt-4">
          <Button href="/patient/find-doctors">Find a doctor</Button>
        </div>
      )}
    </>
  );
}
