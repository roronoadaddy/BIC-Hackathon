"use client";

import Link from "next/link";
import DoctorBadge from "../../components/ui/doctor-badge";
import Icon from "../../components/ui/icon";
import { Empty, Heading, Tile, card, link } from "../../components/ui/primitives";
import { AppointmentCard } from "../../components/shared/appointment-card";
import FlaggedCheckIns from "../../features/patients/flagged-check-ins";
import { usePortal } from "../../components/providers/portal-store";
import { isFlagged } from "../../lib/ai/recovery-safety";

export default function DoctorDashboard() {
  const { myDoctor, appointments, checks, patients, me } = usePortal();
  const active = appointments.filter((item) => ["Pending", "Confirmed"].includes(item.status));
  const flagged = patients.filter((patient) =>
    checks.some(
      (check) =>
        check.patient_id === patient.id && isFlagged(check),
    ),
  );

  const stats = [
    { label: "Confirmed visits", count: appointments.filter((a) => a.status === "Confirmed").length, icon: "calendar" },
    { label: "Pending requests", count: appointments.filter((a) => a.status === "Pending").length, icon: "clock" },
    { label: "Flagged patients", count: flagged.length, icon: "pulse" },
  ];

  return (
    <>
      <Heading title={<>Namaste, {me?.full_name ?? "Doctor"} <DoctorBadge approved={myDoctor?.approved} /></>}>
        Review appointment requests and see which fictional patients may need follow-up.
      </Heading>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <section className={`${card} p-5`} key={stat.label}>
            <Tile icon={stat.icon} />
            <p className="mt-3 font-bold text-muted">{stat.label}</p>
            <p className="text-3xl font-extrabold">{stat.count}</p>
          </section>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">Appointments</h2>
            <Link className={link} href="/doctor/appointments">
              View all <Icon name="arrow" size={16} />
            </Link>
          </div>
          <div className="grid gap-3">
            {active.length ? (
              active.slice(0, 3).map((appointment) => (
                <AppointmentCard appointment={appointment} key={appointment.id} viewer="doctor" />
              ))
            ) : (
              <Empty>No active appointments.</Empty>
            )}
          </div>
        </section>
        <section>
          <h2 className="flex min-h-11 items-center text-lg font-extrabold">
            Flagged check-ins
          </h2>
          <FlaggedCheckIns patients={flagged} />
        </section>
      </div>
    </>
  );
}
