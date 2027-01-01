"use client";

import { authenticatedFetch } from "../../lib/supabase/client";
import { useRef, useState } from "react";
import { Button, Heading, card, field } from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";
import { detectLanguage, minimumUrgency, higherUrgency } from "../../lib/ai/recovery-safety";
import { localReview, messages } from "../../lib/ai/recovery-guidance";
import { BookingPanel } from "../doctors/book-appointment";

const painOptions = [[2, "Mild"], [5, "Moderate"], [7, "Severe but controllable"], [10, "Unbearable"]];
const empty = {
  notes: "", duration: "", temperature: "", age: "", existingConditions: "", currentMedicines: "",
};
const sections = [
  "summary", "trend", "possibleReasons", "professional", "why",
  "whatToDoNow", "whatToTellDoctor", "warningSigns",
];

function Review({ review, notes }) {
  const t = messages(review.language);
  const urgent = ["emergency", "today"].includes(review.urgency);
  return (
    <section className={card + " min-w-0 p-5"} aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">{t.headings[0]}</h2>
        <strong className={"rounded-lg px-3 py-1 " + (urgent ? "bg-rose" : "bg-mist")}>
          {t.urgency[review.urgency]}
        </strong>
      </div>
      <p className="mt-3 break-words text-sm text-muted">{t.quote} “{notes}”</p>
      <dl className="mt-4 grid gap-3">
        {sections.map((key, index) => key === "why" && !review.professional ? null : (
          <div className="border-t border-line pt-3" key={key}>
            <dt className="font-bold">{t.headings[index + 1]}</dt>
            <dd className="mt-1 break-words leading-relaxed">
              {key === "professional" && !review.professional
                ? t.routing[review.routing?.status] ?? t.routing.unavailable
                : review[key]}
              {key === "professional" && review.professional && review.routing && (
                <p className="mt-1 text-sm text-muted">{t.routing[review.routing.status]}</p>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function CheckInForm({ startNew }) {
  const { addCheckIn, checks, setError, setNotice } = usePortal();
  const [values, setValues] = useState(empty);
  const [hasPain, setHasPain] = useState("");
  const [severity, setSeverity] = useState("");
  const [reply, setReply] = useState("auto");
  const [busy, setBusy] = useState(false);
  const [savedId, setSavedId] = useState(null);
  const [result, setResult] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [saveWarning, setSaveWarning] = useState(false);
  const output = useRef(null);

  const language = reply === "auto" ? detectLanguage(values.notes) : reply;
  const t = messages(language);
  const pain = hasPain === "yes" ? Number(severity) : 0;
  const temperature = values.temperature === "" ? null : Number(values.temperature);
  const minimum = minimumUrgency({ ...values, pain, temperature }, answers, result?.questions);
  const urgency = higherUrgency(minimum, result?.urgency ?? "monitor");
  const emergency = urgency === "emergency";
  const followUp = result?.status === "follow_up";
  const complete = result?.status === "review";

  function bind(name) {
    return {
      name, value: values[name],
      onChange: (event) => setValues({ ...values, [name]: event.target.value }),
    };
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || complete) return;
    if (!values.notes.trim()) {
      setError("Describe how you are feeling.");
      return;
    }
    setError("");
    setBusy(true);
    setSaveWarning(false);
    let id = savedId;
    try {
      if (!id) {
        const details = {
          duration: values.duration.trim(),
          age: values.age === "" ? null : Number(values.age),
          existingConditions: values.existingConditions.trim(),
          currentMedicines: values.currentMedicines.trim(),
        };
        id = await addCheckIn({ notes: values.notes.trim(), temperature, pain, language, details });
        if (!id) return;
        setSavedId(id);
      }
      const response = await authenticatedFetch("/api/ai/recovery-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkInId: id, answers: followUp ? answers : undefined }),
      });
      if (!response.ok) throw new Error();
      const { review, saved } = await response.json();
      if (review.status === "follow_up") setAnswers(review.questions.map(() => ""));
      setResult(review);
      setSaveWarning(!saved);
    } catch {
      if (!id) {
        setError("Could not save your check-in. Check the connection and try again.");
        return;
      }
      setSaveWarning(true);
      const history = checks.filter((check) => check.id !== id).slice(-5);
      setResult(localReview(language, urgency, pain, history));
    } finally {
      setBusy(false);
      if (id) requestAnimationFrame(() => output.current?.focus());
    }
  }

  return (
    <div className="grid min-w-0 content-start gap-4">
      {(emergency || urgency === "today") && (
        <div className="sticky top-2 z-10 rounded-xl border border-rose bg-[#ffe2ec] p-4 text-[#401420]" role="alert">
          {emergency ? (
            <>
              <a href="tel:102" className="text-xl font-extrabold underline">Call 102</a>
              <p className="mt-1 font-semibold">{t.call}</p>
            </>
          ) : <strong>{t.today}</strong>}
        </div>
      )}
      <form className="grid min-w-0 gap-4" onSubmit={submit}>
        {!savedId && (
          <fieldset disabled={busy} className={card + " grid min-w-0 gap-4 p-5"}>
            <h2 className="text-lg font-extrabold">Today’s check-in</h2>
            <label className="grid gap-2 font-bold">
              How are you feeling?
              <textarea {...bind("notes")} className={field} maxLength={1000} rows={4} required
                placeholder="Describe what you feel in English, नेपाली or Romanized Nepali" />
              <span className="text-right text-xs font-medium text-muted">{values.notes.length}/1000</span>
            </label>
            <fieldset>
              <legend className="font-bold">Do you have pain?</legend>
              <div className="mt-2 flex gap-6">
                {["no", "yes"].map((choice) => (
                  <label key={choice} className="flex min-h-10 items-center gap-2 font-semibold">
                    <input type="radio" name="pain" value={choice} checked={hasPain === choice}
                      required onChange={() => { setHasPain(choice); setSeverity(""); }} />
                    {choice === "no" ? "No" : "Yes"}
                  </label>
                ))}
              </div>
              {hasPain === "yes" && (
                <label className="mt-2 grid gap-2 font-semibold">
                  How strong is the pain?
                  <select className={field} value={severity} required onChange={(event) => setSeverity(event.target.value)}>
                    <option value="">Choose a level</option>
                    {painOptions.map(([score, label]) => <option key={score} value={score}>{label}</option>)}
                  </select>
                </label>
              )}
            </fieldset>
            <fieldset className="grid min-w-0 gap-3 sm:grid-cols-2">
              <legend className="mb-2 text-sm font-bold text-muted">Optional details</legend>
              <label className="grid gap-2 font-semibold">
                Temperature (°C)
                <input {...bind("temperature")} className={field} min="30" max="45" step="0.1" type="number" placeholder="30–45" />
              </label>
              <label className="grid gap-2 font-semibold">
                Age in years
                <input {...bind("age")} className={field} type="number" min="0" max="130" step="1" />
              </label>
              <label className="grid gap-2 font-semibold sm:col-span-2">
                How long have you felt this way?
                <input {...bind("duration")} className={field} maxLength={120} />
              </label>
              <label className="grid gap-2 font-semibold sm:col-span-2">
                Existing conditions
                <input {...bind("existingConditions")} className={field} maxLength={500} />
              </label>
              <label className="grid gap-2 font-semibold sm:col-span-2">
                Current medicines
                <input {...bind("currentMedicines")} className={field} maxLength={500} />
              </label>
            </fieldset>
            <label className="grid gap-2 font-semibold">
              Reply language
              <select className={field} value={reply} onChange={(event) => setReply(event.target.value)}>
                <option value="auto">Match my description</option>
                <option value="en">English</option>
                <option value="ne">नेपाली</option>
                <option value="roman">Romanized Nepali</option>
              </select>
            </label>
            <p className="text-sm leading-relaxed text-muted">
              Google Gemini reviews this check-in, your answers and up to five earlier check-ins.
              Only MediBridge’s trained model suggests a doctor, using an English description of your current physical symptoms.
              Avoid names and identifying details. AI can make mistakes.
            </p>
          </fieldset>
        )}
        <div ref={output} tabIndex={-1} className="min-w-0 outline-none">
          {followUp && (
            <fieldset disabled={busy} className={card + " grid gap-4 p-5"}>
              {!emergency && <h2 className="font-extrabold">{t.more}</h2>}
              {!emergency && <p className="text-sm text-muted">{t.optional}</p>}
              {result.questions.map((question, index) => emergency && !answers[index] ? null : (
                <label className="grid gap-2 font-semibold" key={index}>
                  {emergency ? t.quote : question}
                  <textarea className={field} rows={2} maxLength={500} value={answers[index]}
                    onChange={(event) => setAnswers(answers.with(index, event.target.value))} />
                </label>
              ))}
            </fieldset>
          )}
          {complete && <Review review={result} notes={values.notes} />}
          {saveWarning && <p role="alert" className="mt-2 text-sm">Your check-in was saved. We could not confirm that the review was saved.</p>}
        </div>
        {complete ? (
            <Button kind="outline" onClick={() => { setNotice(""); startNew(); }}>New check-in</Button>
        ) : (
          <Button disabled={busy} type="submit">
            {busy ? t.waiting : followUp ? t.finish : emergency ? "Save check-in" : "Save and review"}
          </Button>
        )}
      </form>
      {complete && !emergency && !saveWarning && savedId && result.routing?.label && (
        <BookingPanel key={savedId} checkInId={savedId} />
      )}
    </div>
  );
}

export default function RecoveryView() {
  const { checks, deleteCheckIn, dayLabel } = usePortal();
  const [entry, setEntry] = useState(0);
  return (
    <>
      <Heading title="Recovery check-in">Track symptoms between visits. This page does not send medical alerts.</Heading>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <CheckInForm key={entry} startNew={() => setEntry(entry + 1)} />
        <section className={card + " min-w-0 p-5"}>
          <h2 className="text-lg font-extrabold">Recent check-ins</h2>
          {!checks.length && <p className="mt-3 text-muted">Your saved check-ins will appear here.</p>}
          <ul className="mt-3 grid gap-3">
            {checks.slice(-5).reverse().map((check) => (
              <li className="border-t border-line pt-3" key={check.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>
                    {dayLabel(check.day)} · {check.pain}/10 pain
                    {check.temperature != null && " · " + check.temperature + " °C"}
                  </strong>
                  <Button aria-label={"Delete check-in from " + dayLabel(check.day)}
                    className="min-h-9 px-3 py-1" kind="outline" onClick={() => deleteCheckIn(check.id)}>
                    Delete
                  </Button>
                </div>
                {check.notes && <p className="mt-1 break-words text-muted">{check.notes}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
