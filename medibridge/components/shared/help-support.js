import { Button, Heading, card } from "../ui/primitives";

export default function HelpSupport({ dashboardHref, dashboardLabel = "Back to dashboard" }) {
  return (
    <>
      <Heading title="Help & support">MediBridge is a fictional healthcare prototype.</Heading>
      <section className={`${card} grid max-w-2xl gap-4 p-5`}>
        <p>
          Explore both roles, test a booking or check-in, and try the sample screens. No
          appointments, documents, emails or ambulance requests are sent.
        </p>
        <p className="text-muted">
          MediBridge does not diagnose. For medical advice, contact a qualified clinician or
          your local health facility. In a real emergency call 102.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button href="/">Explore demo roles</Button>
          <Button href={dashboardHref} kind="outline">
            {dashboardLabel}
          </Button>
        </div>
      </section>
    </>
  );
}
