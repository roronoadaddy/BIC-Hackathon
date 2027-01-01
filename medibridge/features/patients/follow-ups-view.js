"use client";

import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Empty, Heading, card, link } from "../../components/ui/primitives";
import FlaggedCheckIns from "./flagged-check-ins";
import { usePortal } from "../../components/providers/portal-store";
import { isFlagged } from "../../lib/ai/recovery-safety";

export default function FollowUpsView() {
  const { appointments, checks, patients, dayLabel } = usePortal();
  const flagged = patients.filter((patient) =>
    checks.some(
      (check) =>
        check.patient_id === patient.id && isFlagged(check),
    ),
  );
  const waiting = appointments.filter((item) =>
    ["Pending", "Confirmed"].includes(item.status),
  );

  return (
    <>
      <Heading title="Follow-ups">
        Review the check-ins that need attention and the visits still to confirm.
      </Heading>
      <div className="grid gap-4 lg:grid-cols-2">
        <section>
          <h2 className="flex min-h-11 items-center text-lg font-extrabold">
            Flagged check-ins
          </h2>
          <FlaggedCheckIns patients={flagged} />
        </section>
        <section className={`${card} p-5`}>
          <h2 className="mb-3 text-lg font-extrabold">Waiting for your review</h2>
          {waiting.length ? (
            <ul className="grid gap-3">
              {waiting.map((item) => (
                <li className="border-line [&:not(:first-child)]:border-t [&:not(:first-child)]:pt-3" key={item.id}>
                  <p className="font-extrabold">{item.patientName}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
                    <span className="flex items-center gap-2">
                      <Icon name="calendar" size={16} />
                      {dayLabel(item.day)}
                    </span>
                    <span className="flex items-center gap-2">
                      <Icon name="clock" size={16} />
                      {item.time}
                    </span>
                    <span className="font-bold text-ink">{item.status}</span>
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No follow-ups waiting.</Empty>
          )}
          <Link className={`${link} mt-4`} href="/doctor/appointments">
            Open appointments <Icon name="arrow" size={16} />
          </Link>
        </section>
      </div>
    </>
  );
}
