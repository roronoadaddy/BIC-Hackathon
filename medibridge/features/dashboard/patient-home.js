"use client";

import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Badge, Button, Empty, Tile, card, link } from "../../components/ui/primitives";
import Chart from "../../components/charts/pain-trend";
import { AppointmentCard } from "../../components/shared/appointment-card";
import { usePortal } from "../../components/providers/portal-store";
import { QUICK_ACTIONS } from "../../constants/workspace";
import Mascot from "@/components/ui/mascot";
import DrSetuChat from "@/components/ui/dr-setu-chat";

export default function PatientHome() {
  const { me, appointments, checks } = usePortal();
  const next = appointments.find((item) => item.status === "Confirmed");
  const firstName = me?.full_name?.trim().split(/\s+/)[0] || "there";

  return (
    <>
      <section className="relative isolate min-h-[420px] overflow-hidden rounded-2xl border border-[#b5e6f8] bg-mist lg:h-[307px] lg:min-h-0">
        <div className="absolute inset-y-0 right-[-40px] hidden w-[45%] items-center justify-end sm:flex lg:top-[48px] lg:right-[120px] lg:bottom-auto lg:items-start">
          <Mascot controls={false} size={190} />
        </div>
        <div className="relative p-5 sm:max-w-[69%] sm:p-8 lg:py-8">
          <p className="mb-3 inline-flex items-center gap-2 text-xs font-extrabold tracking-[.13em] text-[#20576c] uppercase">
            <span className="size-2 rounded-full bg-[#1784a5]" /> Your care dashboard
          </p>
          <h1 className="text-[32px] leading-[1.12] font-extrabold tracking-[-.055em] sm:text-[43px] lg:text-[48px]">
            Namaste, {firstName}!
          </h1>
          <p className="mt-3 max-w-[450px] text-sm leading-relaxed text-muted sm:text-[15px]">
            One platform. Every step of healthcare. Manage your care, understand your
            reports and recover with confidence.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              className="!border-[#6d58dc] !bg-[#6d58dc] !text-white hover:!bg-[#5c49c9]"
              href="/patient/find-doctors"
            >
              <Icon name="calendar" size={18} /> Book an appointment{" "}
              <Icon name="arrow" size={17} />
            </Button>
            <Button kind="outline" href="/patient/reports">
              <Icon name="file" size={18} /> Upload lab report
            </Button>
          </div>
        </div>
      </section>

      <section className="mt-7" aria-labelledby="quick-actions">
        <h2 className="text-[21px] font-extrabold tracking-tight" id="quick-actions">
          Quick actions
        </h2>
        <p className="mt-0.5 text-muted">The care you need, just a click away.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {QUICK_ACTIONS.map((action) => (
            <Link
              className={`${card} group flex min-w-0 flex-col items-start p-3.5 text-left hover:border-[#5ba6bf] hover:bg-paper sm:p-4`}
              href={action.href}
              key={action.href}
            >
              <span className="flex w-full items-center justify-between gap-1">
                <Tile icon={action.icon} tone={action.tone} />
                <Icon
                  className="text-muted group-hover:text-ink"
                  name="arrow"
                  size={17}
                />
              </span>
              <span className="mt-3 text-[15px] font-extrabold sm:text-base">
                {action.title}
              </span>
              <span className="mt-1.5 text-sm leading-relaxed text-muted">
                {action.desc}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-7 grid gap-4 xl:grid-cols-[1.18fr_1fr]">
        <section className={`${card} p-4 sm:p-5`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2">
            <h2 className="text-lg font-extrabold tracking-tight">Next appointment</h2>
            <Link className={link} href="/patient/appointments">
              View all <Icon name="arrow" size={16} />
            </Link>
          </div>
          {next ? (
            <AppointmentCard appointment={next} compact viewer="patient" />
          ) : (
            <Empty>No confirmed appointments yet.</Empty>
          )}
        </section>
        <section className={`${card} p-4 sm:p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <h2 className="text-lg font-extrabold tracking-tight">Recovery snapshot</h2>
            <Link className={link} href="/patient/recovery">
              View progress <Icon name="arrow" size={16} />
            </Link>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-muted">Pain level over time</p>
            <Badge tone="blue">Latest: {checks.at(-1)?.pain}/10</Badge>
          </div>
          <Chart checks={checks} />
        </section>
      </div>
      <DrSetuChat />
    </>
  );
}
