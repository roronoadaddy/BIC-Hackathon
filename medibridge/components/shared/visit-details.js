"use client";

import { useState } from "react";
import { Button } from "../ui/primitives";
import { visitFields, visitRequest, visitTime, urgencyLabels } from "../../lib/visit";

function Answer({ label, children }) {
  return (
    <div>
      <dt className="text-sm font-bold text-muted">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words">{children}</dd>
    </div>
  );
}

function temperature(value) {
  return value == null ? "Not recorded" : value + " °C";
}

// Patient preview and doctor view deliberately render the same snapshot.
export function SharedVisit({ visit }) {
  const check = visit.checkIn;
  return (
    <div className="grid min-w-0 gap-4 text-sm leading-relaxed">
      <dl className="grid min-w-0 gap-3">
        <Answer label="Patient">{visit.patientName || "Name not provided"}</Answer>
        <Answer label="Urgency">{urgencyLabels[visit.urgency]}</Answer>
        {visitFields.map(([key, label]) => (
          <Answer key={key} label={label}>
            {key === "temperature" ? temperature(visit[key]) : visit[key] || "Not provided"}
          </Answer>
        ))}
      </dl>
      <section className="border-t border-line pt-3">
        <h4 className="font-extrabold">Latest check-in at booking</h4>
        {check ? (
          <>
            <p className="text-muted">{visitTime(check.recordedAt)} · Nepal time</p>
            <p className="my-1 whitespace-pre-wrap break-words">{check.notes || "No notes"}</p>
            <p>Pain {check.pain}/10 · Temperature {temperature(check.temperature)}</p>
          </>
        ) : <p>No check-in available.</p>}
      </section>
      <section className="rounded-xl bg-mist p-3">
        <h4 className="font-extrabold">Check-in summary</h4>
        {visit.aiSummary ? (
          <>
            <p className="mb-1 font-bold">AI-generated, please verify</p>
            <p className="whitespace-pre-wrap break-words">{visit.aiSummary}</p>
          </>
        ) : <p>No AI summary available for this check-in.</p>}
      </section>
    </div>
  );
}

export default function VisitDetails({ appointmentId }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [entry, setEntry] = useState(null);

  async function showDetails() {
    setOpen(true);
    setLoading(true);
    setMessage("");
    try {
      const { intake } = await visitRequest("/details", { appointmentId });
      setEntry(intake);
    } catch (error) {
      setMessage(error.code ? error.message : "Could not load the booking information.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Button kind="outline" aria-expanded={open} onClick={open ? () => setOpen(false) : showDetails}>
        {open ? "Close details" : "View appointment details"}
      </Button>
      {open && <div className="mt-4">
        {loading ? <p role="status">Loading shared answers…</p> : message ? (
          <div role="alert"><p>{message}</p><Button kind="outline" onClick={showDetails}>Try again</Button></div>
        ) : entry && (
          <>
            <p className="mb-4 font-bold">Submitted {visitTime(entry.submitted_at)} · Nepal time</p>
            <SharedVisit visit={{
              patientName: entry.patient_name, urgency: entry.urgency, mainProblem: entry.main_problem,
              symptoms: entry.symptoms, onset: entry.onset, severity: entry.severity,
              feelingNow: entry.feeling_now, temperature: entry.temperature,
              medicines: entry.medicines, allergies: entry.allergies,
              checkIn: entry.check_in, aiSummary: entry.ai_summary,
            }} />
          </>
        )}
      </div>}
    </div>
  );
}
