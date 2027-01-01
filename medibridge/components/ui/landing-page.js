"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Icon, { BrandMark } from "./icon";
import { Brand, Button } from "./primitives";
import DrSetuChat from "./dr-setu-chat";
import Mascot from "./mascot";
import styles from "./landing-page.module.css";
import { createClient } from "../../lib/supabase/client";

const DASHBOARD_CACHE = "medibridge-dashboard";

function readDashboardCache() {
  try {
    const role = window.sessionStorage.getItem(DASHBOARD_CACHE);
    return ["patient", "doctor", "emergency", "admin"].includes(role)
      ? `/${role}/dashboard`
      : "/patient/dashboard";
  } catch {
    return "/patient/dashboard";
  }
}

function writeDashboardCache(href) {
  try {
    window.sessionStorage.setItem(DASHBOARD_CACHE, href.split("/")[1] || "patient");
  } catch {
    // Session storage is optional; the live role lookup still works.
  }
}

const navigation = [
  { label: "Why MediBridge", href: "#why" },
  { label: "Services", href: "#services" },
  { label: "How it works", href: "#how-it-works" },
  { label: "For you", href: "#for-you" },
  { label: "Safety", href: "#safety" },
];

const services = [
  {
    number: "01",
    icon: "spark",
    title: "Understand reports",
    body: "Upload a report or prescription and read a plain-language explanation with questions for your doctor.",
    tag: "AI-assisted",
  },
  {
    number: "02",
    icon: "doctors",
    title: "Find the right doctor",
    body: "Describe symptoms, receive a specialty suggestion and compare doctors available for booking.",
    tag: "Doctor search",
  },
  {
    number: "03",
    icon: "calendar",
    title: "Book with clarity",
    body: "Choose an available slot, send a request and follow its status until the doctor responds.",
    tag: "Appointment",
  },
  {
    number: "04",
    icon: "pulse",
    title: "Stay connected after care",
    body: "Record pain, fever and a short note so a concerning recovery check-in can be flagged.",
    tag: "Recovery",
  },
  {
    number: "05",
    icon: "users",
    title: "Give doctors context",
    body: "Review appointment requests, patient answers and shared check-in details.",
    tag: "Doctor workspace",
  },
  {
    number: "06",
    icon: "ambulance",
    title: "Emergency assistance",
    body: "Call 102 for an emergency. Transport requests need staff confirmation.",
    tag: "Call 102",
  },
];

const steps = [
  ["Upload", "Add a report or prescription as a PDF, JPG or PNG."],
  ["Understand", "Read a simple explanation and prepare questions for your doctor."],
  ["Find", "Describe symptoms and see a specialty suggestion, then compare doctors."],
  ["Book", "Choose an open appointment time and follow the appointment status."],
  ["Recover", "Check in after a visit and let a flagged response reach the doctor."],
];

function DashboardPreview() {
  return (
    <div className={`${styles.preview} relative mx-auto w-full max-w-[620px]`}>
      <div aria-hidden="true" className="absolute -inset-12 rounded-full bg-mist/80 blur-3xl" />
      <div className="relative overflow-hidden rounded-[26px] border border-[#badce7] bg-white shadow-[0_28px_80px_rgba(20,35,59,.14)]">
        <div className="flex h-11 items-center justify-between border-b border-line px-4">
          <div className="flex items-center gap-2">
            <BrandMark size={28} />
            <span className="text-[10px] font-extrabold text-ink">MediBridge care dashboard</span>
          </div>
          <div className="flex gap-1.5">
            <span className="size-2 rounded-full bg-[#d3c4d1]" />
            <span className="size-2 rounded-full bg-[#d3c4d1]" />
          </div>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-[1.15fr_.85fr] sm:p-5">
          <div className="rounded-2xl bg-mist p-4 sm:p-5">
            <span className="text-[8px] font-extrabold tracking-[.14em] text-deep uppercase">Your care dashboard</span>
            <p className="mt-3 text-[24px] leading-tight font-extrabold tracking-[-.045em] text-ink sm:text-[30px]">
              Namaste, Anisha.
            </p>
            <p className="mt-2 max-w-[34ch] text-[10px] leading-relaxed text-muted">
              Understand your report, find a doctor and keep recovery in one place.
            </p>
            <span className="mt-4 inline-flex rounded-xl bg-sky px-3 py-2 text-[9px] font-extrabold text-ink">
              Book an appointment →
            </span>
          </div>
          <div className="relative min-h-[168px] overflow-hidden rounded-2xl border border-[#badce7] bg-[#f8fdff]">
            <div className="absolute inset-x-4 top-4 rounded-xl border border-line bg-white p-3 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-extrabold text-ink">Care plan</span>
                <span className="rounded-full bg-[#d6faf2] px-2 py-1 text-[6px] font-extrabold text-[#20576c]">ON TRACK</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {["file", "doctors", "pulse"].map((icon, index) => (
                  <span className={`grid h-9 place-items-center rounded-lg ${index === 1 ? "bg-sky" : "bg-mist"} text-ink`} key={icon}>
                    <Icon name={icon} size={14} />
                  </span>
                ))}
              </div>
            </div>
            <div className="absolute right-3 bottom-3 left-3 rounded-xl bg-ink p-3 text-white">
              <p className="text-[7px] font-extrabold">Next appointment</p>
              <p className="mt-1 text-[6px] text-white/70">Friday · 10:00 AM · General Medicine</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-line bg-paper p-3 sm:grid-cols-4">
          {[
            ["spark", "Reports"],
            ["doctors", "Doctors"],
            ["pulse", "Recovery"],
            ["ambulance", "Emergency"],
          ].map(([icon, label]) => (
            <div className="rounded-xl border border-line bg-white p-2.5" key={label}>
              <span className="grid size-7 place-items-center rounded-lg bg-mist text-deep">
                <Icon name={icon} size={13} />
              </span>
              <p className="mt-2 text-[7px] font-extrabold text-ink">{label}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {[
          ["spark", "Reports", "/patient/reports"],
          ["calendar", "Appointments", "/patient/appointments"],
          ["pulse", "Recovery", "/patient/recovery"],
          ["ambulance", "Emergency", "/patient/emergency"],
        ].map(([icon, label, path]) => (
          <Link prefetch={false} key={path} className="flex min-h-14 items-center gap-2 rounded-xl border border-line p-3 font-bold hover:bg-paper" href={path}>
            <Icon name={icon} size={18} />{label}
          </Link>
        ))}
      </div>
      <a className="font-bold text-danger underline" href="tel:102">Call 102 for emergencies</a>
    </div>
  );
}

function openDrSetu(prompt) {
  window.dispatchEvent(new CustomEvent("dr-setu-open", { detail: prompt ? { prompt } : undefined }));
}

export default function LandingPage() {
  const [authState, setAuthState] = useState("loading");
  const [dashboardHref, setDashboardHref] = useState("/patient/dashboard");
  const progressBar = useRef(null);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const scrollDriven = CSS.supports("animation-timeline: view()");
    // In older browsers, start the transition outside the edge the item left.
    const observer = new IntersectionObserver((entries) => {
      let order = 0;
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (target.hasAttribute("data-float")) {
          target.classList.toggle(styles.paused, !isIntersecting);
          continue;
        }
        if (!isIntersecting) {
          target.classList.remove(styles.enter);
          target.classList.add(styles.outside);
          target.style.setProperty("--lift", boundingClientRect.bottom <= 0 ? "-42px" : "42px");
          continue;
        }
        if (!target.classList.contains(styles.outside)) continue;
        target.style.setProperty("--reveal-delay", `${Math.min(order++, 4) * 80}ms`);
        target.classList.replace(styles.outside, styles.enter);
      }
    });
    const targets = scrollDriven ? "[data-float]" : "[data-reveal], [data-float]";
    document.querySelectorAll(targets).forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const bar = progressBar.current;
    let frame;
    const updateProgress = () => {
      frame = undefined;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      bar.style.transform = `scaleX(${progress})`;
    };
    const scheduleProgress = () => {
      frame ??= requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener("scroll", scheduleProgress, { passive: true });
    window.addEventListener("resize", scheduleProgress);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleProgress);
      window.removeEventListener("resize", scheduleProgress);
    };
  }, []);

  useEffect(() => {
    const supabase = createClient();
    let revision = 0;
    let resolved = false;

    async function resolveRole(session) {
      const current = ++revision;
      if (!session?.user) {
        resolved = true;
        setAuthState("signed-out");
        try {
          window.sessionStorage.removeItem(DASHBOARD_CACHE);
        } catch {
          // Session storage is optional.
        }
        return;
      }

      const cachedHref = readDashboardCache();
      resolved = true;
      setDashboardHref(cachedHref);
      setAuthState("signed-in");

      queueMicrotask(async () => {
        const { data } = await supabase.from("profiles").select("role")
          .eq("id", session.user.id).maybeSingle();
        if (current !== revision) return;
        const role = ["admin", "doctor", "emergency", "patient"].includes(data?.role)
          ? data.role
          : "patient";
        const href = `/${role}/dashboard`;
        setDashboardHref(href);
        writeDashboardCache(href);
      });
    }

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (!resolved) void resolveRole(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      void resolveRole(session);
    });
    return () => {
      revision++;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur">
        <span ref={progressBar} aria-hidden="true" className="absolute inset-x-0 bottom-[-1px] h-[2px] origin-left bg-sky" style={{ transform: "scaleX(0)" }} />
        <div className="mx-auto flex h-[76px] w-full max-w-[1180px] items-center justify-between px-5 sm:px-8">
          <Brand className="text-ink" />
          <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
            {navigation.map((item) => (
              <a className="text-sm font-bold text-muted hover:text-ink" href={item.href} key={item.href}>{item.label}</a>
            ))}
          </nav>
          <div className="hidden items-center gap-3 sm:flex">
            {authState === "loading" ? (
              <span aria-label="Checking your account" className="h-11 w-[154px] animate-pulse rounded-xl bg-paper" />
            ) : authState === "signed-in" ? (
              <Button className="rounded-xl px-5" href={dashboardHref}>Dashboard <Icon name="arrow" size={17} /></Button>
            ) : (
              <>
                <Link className="inline-flex min-h-11 items-center px-3 text-sm font-bold text-ink hover:text-deep" href="/login">Log in</Link>
                <Button className="rounded-xl px-5" href="/register">Get started</Button>
              </>
            )}
          </div>
          <details className="relative sm:hidden"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary").focus();
              }
            }}>
            <summary aria-label="Open menu" className="grid size-11 cursor-pointer list-none place-items-center rounded-xl border border-line">
              <Icon name="settings" />
            </summary>
            <nav aria-label="Mobile primary" onClick={(event) => {
              if (event.target.closest("a")) event.currentTarget.closest("details").open = false;
            }} className="absolute right-0 mt-2 grid w-56 gap-1 rounded-xl border border-line bg-white p-2 shadow-xl">
              {navigation.map((item) => (
                <a className="rounded-lg px-3 py-3 text-sm font-bold hover:bg-paper" href={item.href} key={item.href}>{item.label}</a>
              ))}
              {authState === "signed-in" ? (
                <Link className="rounded-lg bg-sky px-3 py-3 text-sm font-bold text-ink" href={dashboardHref}>Dashboard →</Link>
              ) : authState === "signed-out" ? (
                <>
                  <Link className="rounded-lg px-3 py-3 text-sm font-bold hover:bg-paper" href="/login">Log in</Link>
                  <Link className="rounded-lg bg-sky px-3 py-3 text-sm font-bold text-ink" href="/register">Get started</Link>
                </>
              ) : null}
            </nav>
          </details>
        </div>
      </header>

      <main className={styles.motion}>
        <section className="overflow-clip bg-mist">
          <div className={`${styles.hero} mx-auto grid min-h-[690px] w-full max-w-[1180px] items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[.88fr_1.12fr] lg:gap-10 lg:py-20`}>
            <div className="hero-enter relative z-10">
              <span className="inline-flex rounded-full bg-white px-4 py-2 text-xs font-extrabold tracking-[.08em] text-deep uppercase">
                Healthcare, from report to recovery
              </span>
              <h1 className="mt-6 max-w-[14ch] text-[42px] leading-[1.08] font-extrabold tracking-[-.055em] text-ink sm:text-[58px] lg:text-[64px]">
                Care that stays connected.
              </h1>
              <p className="mt-6 max-w-[52ch] text-[16px] leading-relaxed text-muted">
                Find a doctor in Nepal, request an appointment and track your recovery. Get plain-language explanations of medical reports and prescriptions.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button className="rounded-xl px-6" href="/register">Get started <Icon name="arrow" size={17} /></Button>
                <Button className="rounded-xl" href="/doctors" kind="outline">Find a doctor</Button>
              </div>
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                <span className="flex items-center gap-2"><Icon name="shield" size={17} />Account access by role</span>
                <span className="flex items-center gap-2"><Icon name="check" size={17} />Review before sharing</span>
              </div>
            </div>
            <div className="hero-enter-delay relative">
              <div className="hero-preview-float" data-float><DashboardPreview /></div>
            </div>
          </div>
        </section>

        <section className="bg-white" id="why">
          <div className="mx-auto grid w-full max-w-[1180px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[.72fr_1.28fr] lg:gap-20 lg:py-28">
            <div data-reveal="left">
              <p className="text-xs font-extrabold tracking-[.14em] text-deep uppercase">Why MediBridge</p>
              <h2 className="mt-4 text-[34px] leading-tight font-extrabold tracking-[-.045em] text-ink sm:text-[46px]">
                Care gets lost between the moments.
              </h2>
              <p className="mt-5 max-w-[40ch] leading-relaxed text-muted">
                MediBridge brings the next step into view, from a report you cannot read to recovery after a visit.
              </p>
            </div>
            <div className="grid gap-4">
              {[
                ["01", "A report you cannot read", "Numbers, ranges and abbreviations with no one to explain what they mean for you."],
                ["02", "No idea which doctor to see", "You leave with a piece of paper instead of a referral, and the next step stays unclear."],
                ["03", "Care stops after the visit", "Nobody checks how you are recovering, so a slow recovery is noticed late or not at all."],
              ].map(([number, title, body]) => (
                <article data-reveal="right" className="grid gap-5 rounded-2xl border border-line p-5 sm:grid-cols-[55px_1fr] sm:p-7" key={title}>
                  <span className="text-sm font-extrabold text-deep">{number}</span>
                  <div>
                    <h3 className="text-xl font-extrabold text-ink">{title}</h3>
                    <p className="mt-2 leading-relaxed text-muted">{body}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-paper" id="services">
          <div className="mx-auto w-full max-w-[1180px] px-5 py-20 sm:px-8 lg:py-28">
            <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
              <div data-reveal className="max-w-[640px]">
                <p className="text-xs font-extrabold tracking-[.14em] text-deep uppercase">Services</p>
                <h2 className="mt-4 text-[34px] leading-tight font-extrabold tracking-[-.045em] text-ink sm:text-[46px]">
                  One care journey. Six clear services.
                </h2>
              </div>
              <p data-reveal className="max-w-[44ch] leading-relaxed text-muted">
                Understand your documents, find a doctor and follow your recovery.
              </p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service, index) => (
                <article data-reveal className={`group rounded-2xl border p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(20,35,59,.08)] ${index === 0 ? "border-[#b5e6f8] bg-mist" : "border-line bg-white"}`} key={service.title}>
                  <div className="flex items-start justify-between gap-4">
                    <span className={`${styles.accent} grid size-12 place-items-center rounded-xl bg-sky text-ink`}>
                      <Icon name={service.icon} />
                    </span>
                    <span className="text-xs font-extrabold text-deep">{service.number}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold text-ink">{service.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{service.body}</p>
                  <span className="mt-5 inline-flex rounded-full bg-paper px-3 py-1.5 text-xs font-bold text-deep">{service.tag}</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white" id="how-it-works">
          <div className="mx-auto w-full max-w-[1180px] px-5 py-20 sm:px-8 lg:py-28">
            <div data-reveal className="text-center">
              <p className="text-xs font-extrabold tracking-[.14em] text-deep uppercase">How it works</p>
              <h2 className="mx-auto mt-4 max-w-[22ch] text-[34px] leading-tight font-extrabold tracking-[-.045em] text-ink sm:text-[46px]">
                Five steps, in the order care happens.
              </h2>
            </div>
            <ol className="mt-14 grid gap-5 md:grid-cols-3 lg:grid-cols-5">
              {steps.map(([title, body], index) => (
                <li data-reveal className="relative rounded-2xl border border-line p-5" key={title}>
                  <span className={`${styles.accent} grid size-10 place-items-center rounded-full bg-ink text-sm font-extrabold text-white`}>{index + 1}</span>
                  <h3 className="mt-5 text-lg font-extrabold text-ink">{title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-mist" id="for-you">
          <div className="mx-auto w-full max-w-[1180px] px-5 py-20 sm:px-8 lg:py-28">
            <div data-reveal className="text-center">
              <p className="text-xs font-extrabold tracking-[.14em] text-deep uppercase">For you</p>
              <h2 className="mt-4 text-[34px] font-extrabold tracking-[-.045em] text-ink sm:text-[46px]">One platform, two workspaces.</h2>
            </div>
            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              <article data-reveal="left" className="rounded-3xl bg-ink p-7 text-white sm:p-10">
                <span className="grid size-12 place-items-center rounded-xl bg-sky text-ink"><Icon name="user" /></span>
                <h3 className="mt-6 text-[26px] font-extrabold">For patients</h3>
                <p className="mt-3 max-w-[45ch] leading-relaxed text-white/70">Keep your own care in one place and know what happens next.</p>
                <ul className="mt-6 grid gap-3">
                  {["Reports and prescriptions", "Every appointment status", "Your recovery log", "Transport requests"].map((item) => (
                    <li className="flex gap-3" key={item}><Icon className="shrink-0 text-mint" name="check" size={18} />{item}</li>
                  ))}
                </ul>
                <Button className="mt-8 rounded-xl" prefetch={false} href="/patient/dashboard">Patient dashboard <Icon name="arrow" size={17} /></Button>
              </article>
              <article data-reveal="right" className="rounded-3xl border border-line bg-white p-7 sm:p-10">
                <span className="grid size-12 place-items-center rounded-xl bg-mist text-deep"><Icon name="doctors" /></span>
                <h3 className="mt-6 text-[26px] font-extrabold text-ink">For doctors</h3>
                <p className="mt-3 max-w-[45ch] leading-relaxed text-muted">See requests and check-ins that need a decision, without hunting for them.</p>
                <ul className="mt-6 grid gap-3 text-ink">
                  {["Requests to accept or decline", "Appointment intake details", "Check-ins flagged for follow-up", "Confirmed patient visits"].map((item) => (
                    <li className="flex gap-3" key={item}><Icon className="shrink-0 text-deep" name="check" size={18} />{item}</li>
                  ))}
                </ul>
                <Button className="mt-8 rounded-xl" prefetch={false} href="/doctor/dashboard" kind="outline">Doctor dashboard <Icon name="arrow" size={17} /></Button>
              </article>
            </div>
          </div>
        </section>

        <section className="overflow-clip bg-white" id="interact">
          <div className="mx-auto grid w-full max-w-[1180px] items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[.9fr_1.1fr] lg:py-28">
            <div data-reveal="left" className="relative mx-auto w-full max-w-[360px]">
              <div aria-hidden="true" className="absolute inset-10 rounded-full bg-mist blur-3xl" />
              <div className="relative mascot-stage" data-float>
                <Mascot controls={false} size={280} />
              </div>
            </div>
            <div data-reveal="right">
              <p className="text-xs font-extrabold tracking-[.14em] text-deep uppercase">Interact with Dr.Setu</p>
              <h2 className="mt-4 max-w-[18ch] text-[34px] leading-tight font-extrabold tracking-[-.045em] text-ink sm:text-[46px]">
                Ask Dr.Setu about your next step.
              </h2>
              <p className="mt-5 max-w-[52ch] leading-relaxed text-muted">
                Dr.Setu follows your pointer, blinks, reacts to taps and answers through the MediBridge care guide. Try a quick prompt or ask your own question.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-sky bg-sky px-5 text-sm font-extrabold text-ink hover:bg-[#8bdefc]" onClick={() => openDrSetu("How do I understand a report?")} type="button">
                  Ask about a report <Icon name="arrow" size={17} />
                </button>
                <button className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-white px-5 text-sm font-extrabold text-ink hover:bg-paper" onClick={() => openDrSetu("How do I find a doctor?")} type="button">
                  Find a doctor
                </button>
                <button className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-white px-5 text-sm font-extrabold text-ink hover:bg-paper" onClick={() => openDrSetu("How do I book an appointment?")} type="button">
                  How to book
                </button>
              </div>
              <button className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-extrabold text-deep hover:underline" onClick={() => openDrSetu()} type="button">
                Open free chat with Dr.Setu <Icon name="arrow" size={16} />
              </button>
            </div>
          </div>
        </section>

        <section className="bg-white" id="safety">
          <div className="mx-auto w-full max-w-[1180px] px-5 py-20 sm:px-8 lg:py-24">
            <div data-reveal className="rounded-3xl border border-line bg-alert p-7 sm:p-10">
              <div className="grid gap-8 lg:grid-cols-[.7fr_1.3fr]">
                <div>
                  <p className="text-xs font-extrabold tracking-[.14em] text-danger uppercase">Safety first</p>
                  <h2 className="mt-4 text-[28px] leading-tight font-extrabold tracking-[-.04em] text-ink sm:text-[36px]">
                    MediBridge does not diagnose.
                  </h2>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <p className="leading-relaxed text-muted"><strong className="text-ink">AI explanations may contain mistakes.</strong> Confirm every result with your doctor.</p>
                  <p className="leading-relaxed text-muted"><strong className="text-ink">Call 102 for emergencies.</strong> A transport request does not guarantee pickup.</p>
                  <p className="leading-relaxed text-muted"><strong className="text-ink">Protect your privacy.</strong> Remove identifying details before sending documents to AI.</p>
                  <p className="leading-relaxed text-muted"><strong className="text-ink">Not monitored in real time.</strong> Recovery flags do not replace clinical assessment.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-ink">
          <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-8 px-5 py-16 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:py-20">
            <div data-reveal>
              <p className="text-xs font-extrabold tracking-[.14em] text-sky uppercase">Access your workspace</p>
              <h2 className="mt-4 max-w-[18ch] text-[34px] leading-tight font-extrabold tracking-[-.045em] text-white sm:text-[46px]">
                Take the next step with confidence.
              </h2>
            </div>
            <div data-reveal className="flex flex-wrap gap-3">
              <Button className="rounded-xl" prefetch={false} href="/patient/dashboard">Patient dashboard <Icon name="arrow" size={17} /></Button>
              <Button className="rounded-xl border-white/30! bg-transparent! text-white! hover:bg-white/10!" href="/register" kind="outline">Create an account</Button>
            </div>
          </div>
        </section>
      </main>

      <footer className={`${styles.motion} border-t border-line bg-white`}>
        <div className="mx-auto w-full max-w-[1180px] px-5 py-12 sm:px-8">
          <div className="grid gap-10 md:grid-cols-[1fr_auto]">
            <div data-reveal>
              <Brand className="text-ink" />
              <p className="mt-4 max-w-[40ch] leading-relaxed text-muted">One platform for the moments between report, doctor, visit and recovery.</p>
            </div>
            <nav data-reveal aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-3 sm:grid-cols-3">
              {navigation.map((item) => (
                <a className="text-sm font-bold text-muted hover:text-ink" href={item.href} key={item.href}>{item.label}</a>
              ))}
              <Link className="text-sm font-bold text-muted hover:text-ink" href="/login">Log in</Link>
              <Link className="text-sm font-bold text-muted hover:text-ink" href="/register">Get started</Link>
              <Link className="text-sm font-bold text-muted hover:text-ink" prefetch={false} href="/patient/help">Help & support</Link>
            </nav>
          </div>
          <div data-reveal className="mt-10 flex flex-wrap justify-between gap-4 border-t border-line pt-6 text-sm text-muted">
            <span>MediBridge · Nepal</span>
            <span>MediBridge does not diagnose. In a real emergency call 102.</span>
          </div>
        </div>
      </footer>
      <DrSetuChat />
    </>
  );
}
