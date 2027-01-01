"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "../../components/ui/icon";
import { Button, Heading, card, field, link } from "../../components/ui/primitives";
import { AppointmentCard } from "../../components/shared/appointment-card";
import { useDemo } from "../../components/providers/demo-store";
import { DEMO_DOCTORS, DEMO_TIMES } from "../../constants/demo-data";
import { formSubmit } from "../../lib/forms";
import { bookableDays } from "./booking-days";

export default function BookAppointment({ doctorId }) {
  const {
    appointments,
    addAppointment,
    available,
    schedule,
    weekdayOf,
    dayLabel,
    patient,
    requireOnline,
    setError,
    setNotice,
  } = useDemo();
  const doctor = DEMO_DOCTORS[doctorId];
  const days = doctor ? bookableDays(doctorId, available, schedule, weekdayOf) : [];
  const [requestedDay, setRequestedDay] = useState(null);
  const [slot, setSlot] = useState("");
  const [booked, setBooked] = useState(null);
  const day =
    requestedDay !== null && days.includes(requestedDay)
      ? requestedDay
      : (days[2] ?? days[0]);
  const nextId = appointments.reduce((max, item) => Math.max(max, item.id), 0) + 1;

  if (!doctor) {
    return (
      <>
        <Heading title="Doctor not found">
          This provider is not part of the demo directory.
        </Heading>
        <Button href="/patient/find-doctors" kind="outline">
          Back to doctors <Icon name="arrow" size={17} />
        </Button>
      </>
    );
  }

  if (booked) {
    return (
      <>
        <Heading title="Booking request received">
          Your appointment will be confirmed when the doctor accepts.
        </Heading>
        <div className="mb-4 max-w-2xl">
          <AppointmentCard appointment={booked} compact viewer="patient" />
        </div>
        <Button href="/patient/appointments">
          View appointments <Icon name="arrow" size={17} />
        </Button>
      </>
    );
  }

  return (
    <>
      <Link className={link} href={`/patient/find-doctors/${doctorId}`}>
        ← Back to profile
      </Link>
      <Heading title="Book an appointment">
        {doctor.name} · {doctor.place}
      </Heading>
      <form
        className={`${card} grid max-w-2xl gap-4 p-5`}
        onSubmit={formSubmit(() => {
          if (!requireOnline()) return;
          if (!slot || !days.includes(day)) {
            setError("Select an available time.");
            return;
          }
          const appointment = {
            id: nextId,
            doctor: doctorId,
            day,
            time: slot,
            status: "Pending",
            patient,
          };
          addAppointment(appointment);
          setBooked(appointment);
          setNotice("Booking request sent to the doctor.");
        })}
      >
        <label className="grid gap-2 font-bold">
          Appointment day
          <select
            className={field}
            onChange={(event) => {
              setRequestedDay(Number(event.target.value));
              setSlot("");
            }}
            value={day}
          >
            {days.map((option) => (
              <option key={option} value={option}>
                {dayLabel(option)}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className="mb-2 font-bold">Available times (Nepal Time)</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {DEMO_TIMES.map((time) => {
              const taken = appointments.some(
                (item) =>
                  item.doctor === doctorId &&
                  item.day === day &&
                  item.time === time &&
                  ["Pending", "Confirmed"].includes(item.status),
              );
              return (
                <button
                  aria-pressed={slot === time}
                  className={`${card} min-h-12 px-2 font-bold aria-pressed:bg-sky disabled:bg-paper disabled:text-muted disabled:line-through`}
                  disabled={taken}
                  key={time}
                  onClick={() => setSlot(time)}
                  type="button"
                >
                  {time}
                </button>
              );
            })}
          </div>
        </fieldset>
        <Button type="submit" disabled={!days.length}>
          Send booking request
        </Button>
      </form>
    </>
  );
}
