"use client";

import Icon from "../../components/ui/icon";
import DoctorBadge from "../../components/ui/doctor-badge";
import { Empty, Heading, Tile, card } from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";

export default function CareTimeline() {
  const { appointments, checks, dayLabel } = usePortal();
  const visits = appointments
    .filter((item) => item.status !== "Cancelled")
    .map((item) => ({
      key: `visit-${item.id}`,
      day: item.day,
      icon: "calendar",
      title: <>{item.doctorName} <DoctorBadge approved={item.doctorApproved} /> {"\u00b7"} {item.status.toLowerCase()}</>,
      detail: `${item.time} · ${item.doctorPlace}`,
    }));
  const entries = [
    ...visits,
    ...checks.slice(-3).map((check, index) => ({
      key: `check-${index}`,
      day: check.day,
      icon: "pulse",
      title: `Recovery check-in · ${check.pain}/10 pain` +
        (check.temperature == null ? "" : ` · ${check.temperature} °C`),
      detail: check.notes || "No notes recorded.",
    })),
  ].sort((a, b) => b.day - a.day);

  return (
    <>
      <Heading title="Health history">
        A single timeline of your visits and check-ins. Nothing here is a real medical
        record.
      </Heading>
      {entries.length ? (
        <ol className={`${card} grid max-w-3xl gap-4 p-5`}>
          {entries.map((entry) => (
            <li className="flex gap-3 border-line [&:not(:first-child)]:border-t [&:not(:first-child)]:pt-4" key={entry.key}>
              <Tile icon={entry.icon} />
              <div className="min-w-0">
                <p className="font-extrabold">
                  {dayLabel(entry.day, { weekday: "long", month: "short", day: "numeric" })}
                </p>
                <p className="mt-0.5 font-semibold">{entry.title}</p>
                <p className="mt-0.5 break-words text-muted">{entry.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <Empty>No history yet. Book a visit or save a check-in to start your timeline.</Empty>
      )}
      <p className="mt-4 flex items-center gap-2 text-muted">
        <Icon name="shield" size={17} />
        Sample data only · Fictional patient record
      </p>
    </>
  );
}
