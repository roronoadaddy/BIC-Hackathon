import { Button, Heading, card } from "../ui/primitives";

export default function HelpSupport({ dashboardHref, dashboardLabel = "Back to dashboard" }) {
  return (
    <>
      <Heading title="Help & support">MediBridge is a fictional healthcare prototype.</Heading>
      <section className={`${card} grid max-w-2xl gap-4 p-5`}>
        <p>
          Explore both roles and try the fictional sample screens. Report and prescription
          uploads are sent to Google Gemini only after you sign in and consent. Fixed
          sample explanations stay in your browser.
        </p>
        <p className="text-muted">
          MediBridge does not diagnose. For medical advice, contact a qualified clinician or
          your local health facility. In a real emergency call 102.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button href="/">Explore MediBridge</Button>
          <Button href={dashboardHref} kind="outline">
            {dashboardLabel}
          </Button>
        </div>
      </section>
    </>
  );
}
