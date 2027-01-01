"use client";

import Link from "next/link";
import DoctorBadge from "../../components/ui/doctor-badge";
import { useState } from "react";
import Icon from "../../components/ui/icon";
import { Button, Heading, card, field, link } from "../../components/ui/primitives";
import { AppointmentCard } from "../../components/shared/appointment-card";
import { usePortal } from "../../components/providers/portal-store";
import { SLOTS } from "../../constants/workspace";
import { startsAt } from "../../lib/utils";
import { formSubmit } from "../../lib/forms";
import { bookableDays } from "./booking-days";

export default function BookAppointment({ doctorId }) {
  const {
    appointments,
    addAppointment,
    dayLabel,
    doctorById,
    requireOnline,
    setError,
    today,
  } = usePortal();
  const doctor = doctorById(doctorId);
  const days = doctor ? bookableDays(doctor, today) : [];
  const [requestedDay, setRequestedDay] = useState(null);
  const [slot, setSlot] = useState(null);
  const [bookedId, setBookedId] = useState(null);
  const day =
    requestedDay !== null && days.includes(requestedDay)
      ? requestedDay
      : (days[2] ?? days[0]);
  const booked = appointments.find((item) => item.id === bookedId) ?? null;

  if (!doctor) {
    return (
      <>
        <Heading title="Doctor not found">
          This provider is not in the directory.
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
        {doctor.name} <DoctorBadge approved={doctor.approved} /> · {doctor.place}
      </Heading>
      <form
        className={`${card} grid max-w-2xl gap-4 p-5`}
        onSubmit={formSubmit(async () => {
          if (!requireOnline()) return;
          if (!slot || !days.includes(day)) {
            setError("Select an available time.");
            return;
          }
          const id = await addAppointment({
            doctorId: doctor.id,
            startsAt: startsAt(today, day, slot),
          });
          if (id) setBookedId(id);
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
            {SLOTS.map((time) => {
              const taken =
                days.includes(day) &&
                appointments.some(
                  (item) =>
                    item.doctor_id === doctor.id &&
                    item.starts_at === startsAt(today, day, time) &&
                    ["Pending", "Confirmed"].includes(item.status),
                );
              return (
                <button
                  aria-pressed={slot === time}
                  className={`${card} min-h-12 px-2 font-bold aria-pressed:bg-sky disabled:bg-paper disabled:text-muted disabled:line-through`}
                  disabled={taken}
                  key={time.label}
                  onClick={() => setSlot(time)}
                  type="button"
                >
                  {time.label}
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
