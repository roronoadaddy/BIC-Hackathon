"use client";

import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Empty, Heading, Tile, card, link } from "../../components/ui/primitives";
import { AppointmentCard } from "../../components/shared/appointment-card";
import FlaggedCheckIns from "../../features/patients/flagged-check-ins";
import { useDemo } from "../../components/providers/demo-store";

export default function DoctorDashboard() {
  const { appointments, checks, doctorName, patient } = useDemo();
  const mine = appointments.filter((item) => item.doctor === 0);
  const active = mine.filter((item) => ["Pending", "Confirmed"].includes(item.status));
  const flagged = checks.some((check) => check.pain >= 7 || check.temp >= 38);

  const stats = [
    { label: "Confirmed visits", count: mine.filter((a) => a.status === "Confirmed").length, icon: "calendar" },
    { label: "Pending requests", count: mine.filter((a) => a.status === "Pending").length, icon: "clock" },
    { label: "Flagged patients", count: Number(flagged), icon: "pulse" },
  ];

  return (
    <>
      <Heading title={`Namaste, ${doctorName}`}>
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
          <FlaggedCheckIns patientName={flagged ? patient : ""} />
        </section>
      </div>
    </>
  );
}
