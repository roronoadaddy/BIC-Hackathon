"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "../ui/icon";
import DoctorBadge from "../ui/doctor-badge";
import { Avatar, Brand, card } from "../ui/primitives";
import { initialsOf } from "../../lib/utils";
import menu from "../shared/account-menu.module.css";
import AccountPreferenceLinks from "../shared/account-preference-links";

export default function DemoShell({ section, accountName, children }) {
  const pathname = usePathname();
  const [accountMenu, setAccountMenu] = useState(false);
  const [demoName, setDemoName] = useState(accountName);
  const dashboardHref = section === "patient" ? "/demo/patient" : "/demo/doctor";
  const settingsHref = `/demo/${section}/settings`;
  const helpHref = `/demo/${section}/help`;
  const profileHref = section === "patient" ? "/demo/patient/profile" : "/demo/doctor/profile";
  const personalizationHref = section === "patient" ? "/demo/patient/personalization" : "/demo/doctor/personalization";
  const pageLabel = pathname === settingsHref ? "Settings" : pathname === profileHref ? "Profile" : pathname === personalizationHref ? "Personalization" : pathname === helpHref ? "Help & support" : section === "patient" ? "Home" : "Dashboard";
  const nav = section === "patient"
    ? [
        { label: "Home", icon: "home", href: dashboardHref, active: pathname === dashboardHref },
        { label: "Reports & prescriptions", icon: "spark" },
        { label: "Doctors", icon: "doctors" },
        { label: "Appointments", icon: "calendar" },
        { label: "Recovery", icon: "pulse" },
        { label: "Emergency", icon: "ambulance", urgent: true },
        { label: "Health history", icon: "clock" },
      ]
    : [
        { label: "Dashboard", icon: "home", href: dashboardHref, active: pathname === dashboardHref },
        { label: "Appointments", icon: "calendar" },
        { label: "Patients", icon: "users" },
        { label: "Follow-ups", icon: "pulse" },
        { label: "Schedule", icon: "clock" },
        { label: "Profile", icon: "user" },
      ];
  const mobile = section === "patient"
    ? [
        { label: "Home", icon: "home", href: dashboardHref, active: pathname === dashboardHref },
        { label: "Documents", icon: "spark" },
        { label: "Doctors", icon: "doctors" },
        { label: "Recovery", icon: "pulse" },
        { label: "Emergency", icon: "ambulance", urgent: true },
      ]
    : [
        { label: "Dashboard", icon: "home", href: dashboardHref, active: pathname === dashboardHref },
        { label: "Appointments", icon: "calendar" },
        { label: "Patients", icon: "users" },
        { label: "Profile", icon: "user" },
      ];

  return (
    <div className="min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[224px] flex-col border-r border-line bg-white md:flex xl:w-[248px]">
        <div className="flex h-[73px] items-center border-b border-line px-6">
          <Brand />
        </div>
        <div className="flex flex-1 flex-col overflow-y-auto px-4 pt-6">
          <p className="mb-2 px-3 text-xs font-extrabold tracking-[.14em] text-muted uppercase">
            Workspace
          </p>
          <nav aria-label={`${section} demo navigation`} className="grid gap-1">
            {nav.map((item) => (
              item.active || item.href ? (
                <Link
                  aria-current={item.active ? "page" : undefined}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-bold transition-colors ${item.active ? "bg-mist ring-1 ring-inset ring-[#bce9f9] hover:bg-[#d3f1fb]" : "hover:bg-paper"}`}
                  href={item.href ?? dashboardHref}
                  key={item.label}
                >
                  <Icon className={item.urgent ? "text-danger" : undefined} name={item.icon} />
                  {item.label}
                  {item.active && <span className="ml-auto size-1.5 rounded-full bg-[#167d9c]" />}
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="group flex min-h-12 w-full cursor-not-allowed items-center gap-3 rounded-xl px-3 text-left font-bold text-muted/70 transition-colors hover:bg-paper hover:text-muted"
                  key={item.label}
                >
                  <Icon className={item.urgent ? "text-danger" : undefined} name={item.icon} />
                  {item.label}
                </span>
              )
            ))}
          </nav>
        </div>
        <div className="relative border-t border-line px-4 py-4">
          <button
            aria-expanded={accountMenu}
            className="group relative flex min-h-12 w-full items-center gap-2.5 rounded-xl px-1 text-left transition-colors hover:bg-paper"
            onClick={() => {
              setAccountMenu((open) => !open);
            }}
            type="button"
          >
            <Avatar initials={initialsOf(demoName)} />
            <span className="min-w-0 flex-1 whitespace-normal">
              <span className="block break-words whitespace-normal font-extrabold leading-tight">{demoName} {section === "doctor" && <DoctorBadge approved demo />}</span>
              <span className="block text-muted">{section === "patient" ? "Patient Demo Account" : "Doctor Demo Account"}</span>
            </span>
            <Icon name="down" size={16} className={menu.arrow} />
          </button>
          {accountMenu && (
            <section aria-label="Demo account menu" className={`${card} ${menu.popup} absolute bottom-full left-4 z-30 w-[216px] p-2 shadow-lg`}>
              <div className="mb-1 border-b border-line px-2 py-2">
                <p className="truncate font-extrabold">{demoName} {section === "doctor" && <DoctorBadge approved demo />}</p>
                <p className="text-sm text-muted">{section === "patient" ? "Patient Demo Account" : "Doctor Demo Account"}</p>
              </div>
              <AccountPreferenceLinks profileHref={profileHref} settingsHref={settingsHref} personalizationHref={personalizationHref} helpHref={helpHref} onNavigate={() => setAccountMenu(false)} />
            </section>
          )}
        </div>
      </aside>

      <div className="md:ml-[224px] xl:ml-[248px]">
        <header className="relative z-10 flex h-[73px] items-center justify-between gap-2 border-b border-line bg-white px-4 sm:px-6 xl:px-8">
          <div className="md:hidden"><Brand /></div>
          <div className="hidden items-center gap-2 font-bold md:flex">
            <Link className={menu.portal} href="/">{section === "patient" ? "Patient portal" : "Doctor portal"}</Link>
            <Icon name="chevron" size={14} />
            <span>{pageLabel}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="hidden items-center gap-2 font-semibold text-muted lg:flex">
              <Icon name="calendar" size={17} /> Friday, Jan 1
            </span>
            <span className={`${card} grid size-11 cursor-default place-items-center transition-colors hover:bg-paper`} aria-label="Demo notifications" title="Static demo notifications">
              <Icon name="bell" />
            </span>
            <button
              aria-expanded={accountMenu}
              className="flex min-h-11 items-center gap-1 rounded-full md:hidden"
              onClick={() => {
                setAccountMenu((open) => !open);
              }}
              type="button"
            >
              <Avatar initials={initialsOf(demoName)} />
              <Icon name="down" size={16} className={menu.arrow} />
            </button>
          </div>
        </header>
        {accountMenu && (
          <section aria-label="Demo account menu" className={`${card} ${menu.popup} absolute right-4 top-[66px] z-30 w-[min(280px,calc(100%-2rem))] p-2 shadow-lg md:hidden`}>
            <div className="mb-1 border-b border-line px-2 py-2">
              <p className="truncate font-extrabold">{demoName} {section === "doctor" && <DoctorBadge approved demo />}</p>
              <p className="text-sm text-muted">{section === "patient" ? "Patient Demo Account" : "Doctor Demo Account"}</p>
            </div>
            <AccountPreferenceLinks profileHref={profileHref} settingsHref={settingsHref} personalizationHref={personalizationHref} helpHref={helpHref} onNavigate={() => setAccountMenu(false)} />
          </section>
        )}

        <main className="mx-auto max-w-[1440px] px-4 pt-5 pb-28 outline-none sm:px-6 md:pb-6 xl:px-8 xl:pt-7">
          <div key={pathname} className={menu.page}>{children}</div>
          <footer className="mt-7 flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-t border-line pt-3 text-muted">
            <span className="inline-flex items-center gap-2">
              <Icon name="shield" size={17} /> Demo workspace · Fictional Nepali data
            </span>
            <Link className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 font-bold text-ink hover:underline" href="/">
              Explore MediBridge <Icon name="arrow" size={15} />
            </Link>
          </footer>
        </main>
      </div>

      <nav aria-label={`${section} demo mobile navigation`} className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-white px-1 pt-1 pb-[max(6px,env(safe-area-inset-bottom))] md:hidden">
        {mobile.map((item) => (
          item.active || item.href ? (
            <Link aria-current={item.active ? "page" : undefined} className={`flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-xs font-bold ${item.active ? "bg-mist" : "hover:bg-paper"}`} href={item.href ?? dashboardHref} key={item.label}>
              <Icon name={item.icon} size={19} />
              <span className="w-full truncate text-center">{item.label}</span>
            </Link>
          ) : (
            <span aria-disabled="true" className="flex min-h-14 min-w-0 flex-1 cursor-not-allowed flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-xs font-bold text-muted/70 transition-colors hover:bg-paper" key={item.label}>
              <Icon className={item.urgent ? "text-danger" : undefined} name={item.icon} size={19} />
              <span className="w-full truncate text-center">{item.label}</span>
            </span>
          )
        ))}
      </nav>
    </div>
  );
}
