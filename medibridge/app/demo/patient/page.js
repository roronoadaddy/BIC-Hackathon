"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import Icon from "../../../components/ui/icon";
import Mascot from "../../../components/ui/mascot";
import DemoShell from "../../../components/demo/demo-shell";
import { Avatar, Badge, Button, Tile, card, link } from "../../../components/ui/primitives";

export default function PatientDemoPage() {
  const [bubbleHeight, setBubbleHeight] = useState(44);
  const handleBubbleHeight = useCallback((height) => {
    setBubbleHeight((current) => (Math.abs(current - height) > 1 ? height : current));
  }, []);
  const actions = [
    ["Reports & prescriptions", "Choose a report or prescription for a plain-language explanation.", "spark", "bg-[#d6faf2]", "/demo/patient/reports"],
    ["Find a doctor", "Discover specialists and book an appointment near you.", "doctors", "bg-mist"],
    ["Recovery check-in", "Log how you feel and see your recovery progress.", "pulse", "bg-[#e8efff]"],
    ["Emergency help", "Explore the demo ambulance request and tracker.", "ambulance", "bg-[#ffe2ec]"],
  ];
  const points = "12,84 89,68 165,76 242,84 328,84";

  return (
    <DemoShell accountName="Anisha Rai" section="patient">
      <section
        className="relative isolate grid min-h-[360px] overflow-hidden rounded-2xl border border-[#b5e6f8] bg-mist transition-[min-height] duration-500 ease-in-out sm:grid-cols-[69%_31%]"
        style={{ minHeight: `${360 + Math.max(0, bubbleHeight - 44)}px` }}
      >
        <div className="relative p-5 sm:p-8 lg:py-8">
          <p className="mb-3 inline-flex items-center gap-2 text-xs font-extrabold tracking-[.13em] text-[#20576c] uppercase">
            <span className="size-2 rounded-full bg-[#1784a5]" /> Your care dashboard
          </p>
          <h1 className="text-[32px] leading-[1.12] font-extrabold tracking-[-.055em] sm:text-[43px] lg:text-[48px]">
            Namaste, Anisha!
          </h1>
          <p className="mt-3 max-w-[450px] text-sm leading-relaxed text-muted sm:text-[15px]">
            One platform. Every step of healthcare. Manage your care, understand your
            reports and recover with confidence.
          </p>
          <div className="mt-5">
            <Button kind="outline" className="cursor-not-allowed" title="Demo action unavailable">
              <Icon name="calendar" size={18} /> Book an appointment <Icon name="arrow" size={17} />
            </Button>
          </div>
        </div>
        <div className="hidden items-center justify-center px-2 py-5 sm:flex">
          <Mascot
            controls={false}
            interactive
            onBubbleHeightChange={handleBubbleHeight}
            size={210}
          />
        </div>
      </section>

      <section className="mt-7" aria-labelledby="quick-actions">
        <h2 className="text-[21px] font-extrabold tracking-tight" id="quick-actions">Quick actions</h2>
        <p className="mt-0.5 text-muted">The care you need, just a click away.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {actions.map(([title, desc, icon, tone, href]) => {
            const Action = href ? Link : "div";
            return (
              <Action {...(href ? { href } : { "aria-disabled": true })} className={`${card} group flex min-w-0 ${href ? "" : "cursor-not-allowed"} flex-col items-start p-3.5 transition-all hover:-translate-y-0.5 hover:border-[#5ba6bf] hover:bg-paper sm:p-4`} key={title}>
                <span key="action-icon" className="flex w-full items-center justify-between gap-1">
                  <Tile icon={icon} tone={tone} />
                  <Icon className="text-muted" name="arrow" size={17} />
                </span>
                <span key="action-title" className="mt-3 text-[15px] font-extrabold sm:text-base">{title}</span>
                <span key="action-description" className="mt-1.5 text-sm leading-relaxed text-muted">{desc}</span>
              </Action>
            );
          })}
        </div>
      </section>

      <div className="mt-7 grid gap-4 xl:grid-cols-[1.18fr_1fr]">
        <section className={`${card} p-4 transition-all hover:border-[#5ba6bf] sm:p-5`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2">
            <h2 className="text-lg font-extrabold tracking-tight">Next appointment</h2>
            <span className={`${link} text-muted`}>View all <Icon name="arrow" size={16} /></span>
          </div>
          <article>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar initials="PS" tone="bg-mist" />
                <div>
                  <p className="font-extrabold">Dr. P. Shrestha</p>
                  <p className="mt-0.5 text-muted">General medicine</p>
                </div>
              </div>
              <Badge tone="mint"><Icon name="check" size={12} />Confirmed</Badge>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4 font-semibold">
              <span className="flex items-center gap-2"><Icon name="calendar" size={16} />Monday, Jan 4</span>
              <span className="flex items-center gap-2"><Icon name="clock" size={16} />9:00 AM</span>
              <span className="flex items-center gap-2 text-muted"><Icon name="pin" size={16} />Baneshwor Medical Centre</span>
            </div>
          </article>
        </section>
        <section className={`${card} p-4 transition-all hover:border-[#5ba6bf] sm:p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <h2 className="text-lg font-extrabold tracking-tight">Recovery snapshot</h2>
            <span className={`${link} text-muted`}>View progress <Icon name="arrow" size={16} /></span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-muted">Pain level over time</p>
            <Badge tone="blue">Latest: 2/10</Badge>
          </div>
          <div className="mt-3" role="img" aria-label="Pain trend: 4, 3, 2 out of ten">
            <svg aria-hidden="true" className="h-[105px] w-full" preserveAspectRatio="none" viewBox="0 0 340 106">
              <path d="M0 20h340M0 60h340M0 100h340" stroke="#d3c4d1" strokeDasharray="4 5" />
              <polyline fill="#e1f9ff" points={`12,100 ${points} 328,100`} />
              <polyline fill="none" points={points} stroke="#187b9a" strokeLinejoin="round" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="flex justify-between text-xs font-semibold text-muted"><span>Dec 29</span><span>Jan 1</span></div>
          </div>
        </section>
      </div>
    </DemoShell>
  );
}
