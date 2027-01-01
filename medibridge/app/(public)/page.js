import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Badge, Brand, Button, card } from "../../components/ui/primitives";

export const metadata = {
  title: "One Platform. Every Step of Healthcare.",
  description:
    "MediBridge explains your reports in plain language, helps you find the right doctor, books the visit and follows up while you recover.",
};

const sectionLinks = [
  { label: "The problem", href: "#problem" },
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "For patients and doctors", href: "#for-you" },
  { label: "Safety", href: "#safety" },
];

const problems = [
  {
    title: "A report you cannot read",
    body: "Numbers, ranges and abbreviations, with no one to explain what they mean for you.",
  },
  {
    title: "No idea which doctor to see",
    body: "You leave with a piece of paper instead of a referral, and the next step stays unclear.",
  },
  {
    title: "Care stops after the visit",
    body: "Nobody checks how you are recovering, so a slow recovery is noticed late or not at all.",
  },
];

const features = [
  {
    icon: "spark",
    title: "Plain-language explanations",
    body: "Upload a report or prescription and read a simple explanation with questions to ask your doctor.",
  },
  {
    icon: "doctors",
    title: "Find the right doctor",
    body: "Search by symptom, specialty or place, and compare the providers available to you.",
  },
  {
    icon: "calendar",
    title: "Appointments that show their status",
    body: "Send a booking request and follow it until the doctor confirms or declines.",
  },
  {
    icon: "pulse",
    title: "Recovery check-ins",
    body: "Log pain and temperature after a visit and see your trend in one chart.",
  },
  {
    icon: "users",
    title: "A doctor's view",
    body: "Doctors review requests, confirm visits and spot the check-ins that need follow-up.",
  },
  {
    icon: "ambulance",
    title: "Emergency transport, as a demo",
    body: "Walk through what an ambulance request would look like. Nothing is dispatched.",
  },
];

const steps = [
  {
    title: "Upload",
    body: "Add a report or prescription as a PDF, JPG or PNG.",
  },
  {
    title: "Understand",
    body: "Read what it says in plain language, with questions for your doctor.",
  },
  {
    title: "Find a doctor",
    body: "Search by symptom, specialty or location and open a profile.",
  },
  {
    title: "Book",
    body: "Pick a day and time, then follow the request until it is confirmed.",
  },
  {
    title: "Recover",
    body: "Check in with how you feel and watch the trend over time.",
  },
];

const forPatients = [
  "Your reports and prescriptions in one place",
  "Every appointment and its status",
  "Your own recovery log",
  "A demo ambulance request",
];

const forDoctors = [
  "Requests to accept or decline",
  "Check-ins flagged for follow-up",
  "The days you accept appointments",
  "A sample patient record",
];

export default function LandingPage() {
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Brand className="shrink-0" />
          <nav aria-label="Sections" className="hidden items-center gap-6 lg:flex">
            {sectionLinks.map((section) => (
              <a
                className="inline-flex min-h-11 items-center font-bold text-muted hover:text-ink hover:underline"
                href={section.href}
                key={section.href}
              >
                {section.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              className="inline-flex min-h-11 items-center rounded-xl px-3 font-bold hover:bg-paper"
              href="/login"
            >
              Log in
            </Link>
            <Button href="/register">Get started</Button>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto w-full max-w-[1120px] px-5 pt-12 pb-4 sm:px-8 sm:pt-20">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-16">
            <div>
              <h1 className="text-[40px] leading-[1.05] font-extrabold tracking-[-.055em] sm:text-[56px]">
                One Platform.
                <br />
                Every Step of Healthcare.
              </h1>
              <p className="mt-5 max-w-[46ch] text-[15px] leading-relaxed text-muted sm:text-base">
                MediBridge explains what your reports and prescriptions actually say, helps
                you find the right doctor, books the visit, and stays with you while you
                recover.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button href="/register">
                  Get started <Icon name="arrow" size={17} />
                </Button>
                <Button href="/login" kind="outline">
                  Log in
                </Button>
              </div>
              <p className="mt-4 flex items-center gap-2 text-sm text-muted">
                <Icon name="shield" size={17} />
                Patient and doctor demos · Fictional Nepali data
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-mist p-4 sm:p-6">
              <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-4">
                <div className="rounded-2xl border-2 border-ink bg-white p-4">
                  <p className="text-xs font-extrabold tracking-[.12em] text-muted uppercase">
                    Lab report
                  </p>
                  <dl className="mt-3 grid gap-2 text-sm">
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="font-bold">Hemoglobin</dt>
                      <dd className="font-extrabold tabular-nums">10.8 g/dL</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="font-bold">WBC</dt>
                      <dd className="font-extrabold tabular-nums">7,200 /µL</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="font-bold">PLT</dt>
                      <dd className="font-extrabold tabular-nums">245,000 /µL</dd>
                    </div>
                  </dl>
                  <div className="mt-3 space-y-2">
                    <span className="block h-2 w-full rounded-full bg-[#8acbde]" />
                    <span className="block h-2 w-4/5 rounded-full bg-[#8acbde]" />
                    <span className="block h-2 w-2/3 rounded-full bg-[#8acbde]" />
                  </div>
                  <p className="mt-3 text-xs font-bold text-danger">
                    Flagged low by the sample lab
                  </p>
                </div>

                <div className="flex items-center justify-center sm:block">
                  <span className="grid size-11 place-items-center rounded-full border border-line bg-white">
                    <Icon className="rotate-90 sm:rotate-0" name="arrow" />
                  </span>
                </div>

                <div className="rounded-2xl border-2 border-ink bg-[#d6faf2] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold tracking-[.12em] text-[#20576c] uppercase">
                      In plain language
                    </p>
                    <Badge>Sample</Badge>
                  </div>
                  <p className="mt-3 text-[15px] leading-relaxed font-extrabold">
                    Your haemoglobin is a little below the range this lab uses.
                  </p>
                  <ul className="mt-3 grid gap-2 text-sm">
                    <li className="flex gap-2">
                      <Icon name="check" size={17} /> The other counts on this report look
                      usual.
                    </li>
                    <li className="flex gap-2">
                      <Icon name="help" size={17} /> Ask your doctor what could affect this
                      result.
                    </li>
                  </ul>
                </div>
              </div>
              <p className="mt-4 text-sm text-muted">
                Sample report and sample explanation. MediBridge does not diagnose.
              </p>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="problem-heading"
          className="mt-16 border-t border-line sm:mt-24"
          id="problem"
        >
          <div className="mx-auto grid w-full max-w-[1120px] gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
            <div>
              <h2
                className="text-[28px] leading-tight font-extrabold tracking-[-.045em] sm:text-[34px]"
                id="problem-heading"
              >
                Three places where care gets lost
              </h2>
              <p className="mt-4 max-w-[42ch] leading-relaxed text-muted">
                MediBridge was built around the moments patients in Nepal tell us they get
                stuck in.
              </p>
            </div>
            <ul className="grid">
              {problems.map((problem, index) => (
                <li
                  className="flex gap-4 border-line py-5 first:pt-0 last:pb-0 [&:not(:first-child)]:border-t"
                  key={problem.title}
                >
                  <span className="w-6 shrink-0 pt-0.5 font-extrabold text-muted tabular-nums">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-lg font-extrabold">{problem.title}</h3>
                    <p className="mt-1 leading-relaxed text-muted">{problem.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="features-heading"
          className="border-t border-line bg-paper"
          id="features"
        >
          <div className="mx-auto w-full max-w-[1120px] px-5 py-12 sm:px-8 sm:py-16">
            <h2
              className="text-[28px] leading-tight font-extrabold tracking-[-.045em] sm:text-[34px]"
              id="features-heading"
            >
              What you can do here
            </h2>
            <p className="mt-4 max-w-[58ch] leading-relaxed text-muted">
              Nothing on this list replaces a clinician. Everything on it makes the next
              conversation easier to have.
            </p>
            <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <section className="border-t border-line pt-5" key={feature.title}>
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mist">
                    <Icon name={feature.icon} />
                  </span>
                  <h3 className="mt-3 text-lg font-extrabold">{feature.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{feature.body}</p>
                </section>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="steps-heading" className="border-t border-line" id="how-it-works">
          <div className="mx-auto w-full max-w-[1120px] px-5 py-12 sm:px-8 sm:py-16">
            <h2
              className="text-[28px] leading-tight font-extrabold tracking-[-.045em] sm:text-[34px]"
              id="steps-heading"
            >
              How it works
            </h2>
            <p className="mt-4 max-w-[52ch] leading-relaxed text-muted">
              Five steps, in the order a visit actually happens.
            </p>
            <ol className="mt-10 grid gap-8 md:grid-cols-3 lg:grid-cols-5 lg:gap-6">
              {steps.map((step, index) => (
                <li className="relative border-t border-line pt-5" key={step.title}>
                  <span className="flex size-8 items-center justify-center rounded-full bg-ink text-sm font-extrabold text-white tabular-nums">
                    {index + 1}
                  </span>
                  <h3 className="mt-3 text-lg font-extrabold">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="for-you-heading" className="border-t border-line" id="for-you">
          <div className="mx-auto w-full max-w-[1120px] px-5 py-12 sm:px-8 sm:py-16">
            <h2
              className="text-[28px] leading-tight font-extrabold tracking-[-.045em] sm:text-[34px]"
              id="for-you-heading"
            >
              One platform, two desks
            </h2>
            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-[#b5e6f8] bg-mist p-5 sm:p-7">
                <h3 className="text-[22px] font-extrabold tracking-[-.04em]">For patients</h3>
                <p className="mt-2 leading-relaxed text-muted">
                  Keep your own care in one place and know what happens next.
                </p>
                <ul className="mt-5 grid gap-3">
                  {forPatients.map((item) => (
                    <li className="flex items-start gap-3 font-semibold" key={item}>
                      <Icon className="mt-0.5 shrink-0" name="check" size={17} />
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-6">
                  <Button href="/patient/dashboard">
                    Open the patient demo <Icon name="arrow" size={17} />
                  </Button>
                </div>
              </section>
              <section className={`${card} p-5 sm:p-7`}>
                <h3 className="text-[22px] font-extrabold tracking-[-.04em]">For doctors</h3>
                <p className="mt-2 leading-relaxed text-muted">
                  See the requests and check-ins that need a decision, without hunting for
                  them.
                </p>
                <ul className="mt-5 grid gap-3">
                  {forDoctors.map((item) => (
                    <li className="flex items-start gap-3 font-semibold" key={item}>
                      <Icon className="mt-0.5 shrink-0" name="check" size={17} />
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-6">
                  <Button href="/doctor/dashboard" kind="outline">
                    Open the doctor demo <Icon name="arrow" size={17} />
                  </Button>
                </div>
              </section>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="safety-heading"
          className="border-t border-line"
          id="safety"
        >
          <div className="mx-auto w-full max-w-[1120px] px-5 py-12 sm:px-8 sm:py-16">
            <div className="rounded-2xl border border-line bg-alert p-5 sm:p-8">
              <h2
                className="text-[24px] leading-tight font-extrabold tracking-[-.04em] sm:text-[28px]"
                id="safety-heading"
              >
                MediBridge does not diagnose. Emergency transport is a demo. In a real
                emergency call 102.
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <p className="flex items-start gap-3 leading-relaxed">
                  <Icon className="mt-0.5 shrink-0" name="spark" size={18} />
                  Explanations help you prepare for a conversation. They are not a diagnosis
                  or a treatment plan.
                </p>
                <p className="flex items-start gap-3 leading-relaxed">
                  <Icon className="mt-0.5 shrink-0 text-danger" name="ambulance" size={18} />
                  The ambulance request and tracker are a walk-through. No vehicle is sent.
                </p>
                <p className="flex items-start gap-3 leading-relaxed">
                  <Icon className="mt-0.5 shrink-0" name="shield" size={18} />
                  The demo uses fictional data. Do not enter real health information here.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto w-full max-w-[1120px] px-5 py-12 sm:px-8 sm:py-16">
            <div className="rounded-2xl border border-[#b5e6f8] bg-mist p-6 sm:p-10">
              <h2 className="max-w-[24ch] text-[28px] leading-tight font-extrabold tracking-[-.045em] sm:text-[36px]">
                Start with the demo. It takes a minute.
              </h2>
              <p className="mt-4 max-w-[52ch] leading-relaxed text-muted">
                Both workspaces open straight into sample data, so you can try a booking, a
                check-in and a report explanation without creating anything.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button href="/patient/dashboard">
                  Open the patient demo <Icon name="arrow" size={17} />
                </Button>
                <Button href="/register" kind="outline">
                  Create an account
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-paper">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-10 sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-8">
            <div>
              <div className="inline-block">
                <Brand />
              </div>
              <p className="mt-3 max-w-[34ch] text-sm leading-relaxed text-muted">
                One Platform. Every Step of Healthcare. A hackathon prototype with fictional
                Nepali data.
              </p>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-10 gap-y-3">
              <div className="grid gap-1">
                {sectionLinks.slice(0, 3).map((section) => (
                  <a
                    className="inline-flex min-h-11 items-center font-bold hover:underline"
                    href={section.href}
                    key={section.href}
                  >
                    {section.label}
                  </a>
                ))}
              </div>
              <div className="grid gap-1">
                <Link className="inline-flex min-h-11 items-center font-bold hover:underline" href="/login">
                  Log in
                </Link>
                <Link className="inline-flex min-h-11 items-center font-bold hover:underline" href="/register">
                  Get started
                </Link>
                <Link className="inline-flex min-h-11 items-center font-bold hover:underline" href="/patient/help">
                  Help &amp; support
                </Link>
              </div>
            </nav>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-5 text-sm text-muted">
            <span className="flex items-center gap-2">
              <Icon name="shield" size={17} /> Demo workspace · Fictional Nepali data
            </span>
            <span>MediBridge does not diagnose. In a real emergency call 102.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
