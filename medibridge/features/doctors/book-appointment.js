"use client";

import Link from "next/link";
import DoctorBadge from "../../components/ui/doctor-badge";
import { useEffect, useState } from "react";
import { Button, Heading, card, field, link } from "../../components/ui/primitives";
import { SharedVisit } from "../../components/shared/visit-details";
import { usePortal } from "../../components/providers/portal-store";
import { nepalDay, visitDefaults, visitFields, visitRequest, visitSubmission, visitTime } from "../../lib/visit";

function Emergency() {
  return (
    <div role="alert" className="sticky top-2 z-10 rounded-xl border border-rose bg-[#ffe2ec] p-4 font-bold text-[#401420]">
      Get emergency care immediately. <a href="tel:102" className="underline">Call 102 now</a>.
      Do not wait for an appointment.
    </div>
  );
}

function VisitForm({ doctor, context, target, goBack, refresh, onBooked }) {
  const { addAppointment, requireOnline } = usePortal();
  const [values, setValues] = useState(() => visitDefaults(context));
  const [slot, setSlot] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const shared = visitSubmission(context, values);
  const emergency = shared.urgency === "emergency" || error?.code === "emergency";
  const today = shared.urgency === "today";
  const available = doctor.slots.filter((time) => !today || nepalDay(time) === nepalDay(new Date()));
  const selected = available.includes(slot) ? slot : "";

  function edit(key, value) {
    setConsent(false);
    if (error?.code !== "conflict") setError(null);
    if (key === "slot") setSlot(value);
    else setValues({ ...values, [key]: value });
  }

  async function book(event) {
    event.preventDefault();
    if (busy || emergency || !selected || !consent || !requireOnline()) return;
    setBusy(true);
    setError(null);
    try {
      const id = await addAppointment({
        doctorId: doctor.id, doctorName: doctor.name, startsAt: selected, target, shared, consent,
      });
      if (id) onBooked({ doctor, startsAt: selected });
    } catch (failure) {
      setConsent(false);
      setError(failure.code ? failure : { message: "Booking not confirmed. Check your appointments before retrying." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={book} className={card + " grid min-w-0 gap-4 p-5"}>
      {/* open_visit_slots only returns approved doctors, so the badge is on for
          every card here; it reads as data on the appointment card instead. */}
      <h3 className="text-lg font-extrabold">
        Book with {doctor.name} <DoctorBadge approved />
      </h3>
      {emergency ? <Emergency /> : today && (
        <p className="rounded-xl bg-alert p-3 font-bold" role="alert">
          Seek care today. Do not wait for appointment confirmation.
        </p>
      )}
      <fieldset disabled={busy} className="grid min-w-0 gap-4">
        {!emergency && <label className="grid min-w-0 gap-2 font-bold">
          Available times · Nepal time
          <select className={field + " min-w-0"} required value={selected} onChange={(e) => edit("slot", e.target.value)}>
            <option value="">Choose a time</option>
            {available.map((time) => <option key={time} value={time}>{visitTime(time)}</option>)}
          </select>
        </label>}
        {!emergency && !available.length && <p role="status">This doctor has no remaining times today.</p>}
        <p className="text-sm text-muted">Review the details filled from your latest check-in. Write “None” or “Unknown” where appropriate.</p>
        {visitFields.map(([key, label, max]) => {
          const props = {
            name: key, value: values[key], required: key !== "temperature",
            onChange: (event) => edit(key, event.target.value), className: field + " font-normal",
          };
          return (
            <label className="grid min-w-0 gap-2 font-bold" key={key}>
              {label}
              {max ? (
                <textarea {...props} maxLength={max} rows={2} />
              ) : key === "severity" ? (
                <input {...props} type="number" min="1" max="10" step="1" />
              ) : <input {...props} type="number" min="30" max="45" step="0.1" placeholder="30–45 °C" />}
            </label>
          );
        })}
        {!emergency && selected && (
          <>
            <section className="rounded-xl border border-line p-4">
              <h4 className="font-extrabold">What {doctor.name} will receive</h4>
              <p className="mb-3 text-sm">{visitTime(selected)} · Nepal time</p>
              <SharedVisit visit={shared} />
              <p className="mt-3 text-sm text-muted">Your submission time will also be recorded. Editing these answers leaves the original check-in unchanged.</p>
            </section>
            <label className="flex items-start gap-3 font-semibold">
              <input className="mt-1 size-5 shrink-0" type="checkbox" required checked={consent}
                onChange={(event) => setConsent(event.target.checked)} />
              I agree to share exactly the information above with {doctor.name} when I send this request.
            </label>
          </>
        )}
      </fieldset>
      {error && !emergency && <div role="alert" className="grid gap-2 rounded-xl bg-alert p-3">
        <p>{error.message}</p>
        {error.code === "conflict" && <Button kind="outline" onClick={refresh}>Refresh availability</Button>}
      </div>}
      {!emergency && <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy || !consent || !selected || error?.code === "conflict"}>
          {busy ? "Sending request…" : "Send booking request"}
        </Button>
        {goBack && <Button kind="outline" disabled={busy} onClick={goBack}>Back to doctors</Button>}
      </div>}
    </form>
  );
}

function OpenDoctors({ data, target, refresh }) {
  const [chosen, setChosen] = useState(null);
  const [booked, setBooked] = useState(null);
  const { context, doctors, fallback, requested } = data;
  const selected = doctors.find((doctor) => doctor.id === (target.doctorId || chosen));
  if (booked) return (
    <section role="status" className={card + " grid justify-items-start gap-3 p-5"}>
      <h3 className="font-extrabold">Booking request received</h3>
      <p>{booked.doctor.name} · {visitTime(booked.startsAt)} · Nepal time</p>
      <p>Pending confirmation by the doctor.</p>
      {context.urgency === "today" && <strong>Seek care today. Do not wait for confirmation.</strong>}
      <Button href="/patient/appointments">View appointments</Button>
    </section>
  );
  if (selected) return <VisitForm doctor={selected} context={context} target={target} refresh={refresh}
    goBack={target.doctorId ? null : () => setChosen(null)} onBooked={setBooked} />;

  return (
    <section className="grid gap-3">
      <h3 className="text-lg font-extrabold">Available doctors</h3>
      {context.urgency === "today" && <p role="alert" className="rounded-xl bg-alert p-3 font-semibold">
        Seek care today. Do not wait for an appointment. Only remaining times today are shown.
      </p>}
      {fallback && <p role="status">No open slots for {requested}. {doctors.length
        ? "These general physicians have openings instead." : "No general physicians have openings either."}</p>}
      {!doctors.length && !fallback && <p role="status">No open slots {context.urgency === "today" ? "today" : "in the booking window"}.</p>}
      {doctors.map((doctor) => (
        <article key={doctor.id} className={card + " grid min-w-0 justify-items-start gap-2 p-5"}>
          <h4 className="font-extrabold">
            {doctor.name} <DoctorBadge approved />
          </h4>
          <p>{doctor.specialty} · {doctor.department || "Department not listed"}</p>
          <p className="text-sm text-muted">{doctor.place}</p>
          <p className="font-semibold">Next available · {visitTime(doctor.slots[0])} · Nepal time</p>
          <Button onClick={() => setChosen(doctor.id)}>Book appointment</Button>
        </article>
      ))}
      {!doctors.length && <Button kind="outline" onClick={refresh}>Refresh availability</Button>}
    </section>
  );
}

export function BookingPanel({ doctorId, checkInId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  function refresh() {
    setError(null);
    setData(null);
    setAttempt((current) => current + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    const target = doctorId ? { doctorId } : { checkInId };
    visitRequest("/options", { target }, controller.signal)
      .then((result) => { if (!controller.signal.aborted) setData({ ...result, target }); })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.code ? failure : { message: "Could not load availability." });
      });
    return () => controller.abort();
  }, [doctorId, checkInId, attempt]);

  if (error?.code === "emergency") return <Emergency />;
  if (error) return (
    <div role="alert" className="grid gap-3 rounded-xl bg-alert p-4">
      <p>{error.message}</p><Button kind="outline" onClick={refresh}>Try again</Button>
    </div>
  );
  if (!data) return <p role="status" className={card + " p-5"}>Checking open appointments…</p>;
  return <OpenDoctors data={data} target={data.target} refresh={refresh} />;
}

export default function BookAppointment({ doctorId }) {
  return (
    <>
      <Link className={link} href={"/patient/find-doctors/" + doctorId}>← Back to profile</Link>
      <Heading title="Book an appointment">Choose an open time and review what you want to share.</Heading>
      <div className="max-w-2xl"><BookingPanel key={doctorId} doctorId={doctorId} /></div>
    </>
  );
}
