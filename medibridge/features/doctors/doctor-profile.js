"use client";

import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Avatar, Button, Heading, card, link } from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";
import { WEEKDAYS } from "../../constants/workspace";
import { bookableDays } from "./booking-days";

export default function DoctorProfile({ doctorId }) {
  const { doctorById, today } = usePortal();
  const doctor = doctorById(doctorId);
  const days = doctor ? bookableDays(doctor, today) : [];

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

  return (
    <>
      <Link className={link} href="/patient/find-doctors">
        ← Back to doctors
      </Link>
      <Heading title={doctor.name}>{doctor.specialty}</Heading>
      <div className={`${card} grid max-w-2xl gap-4 p-6`}>
        <Avatar initials={doctor.initials} tone={doctor.tone} />
        <p>
          <strong>{doctor.years} years’ experience</strong> · {doctor.place}
        </p>
        <p>
          Consultations are available in Nepali and English. This fictional profile is for
          prototype use.
        </p>
        <p className="text-muted">
          Typical schedule:{" "}
          {doctor.weekdays.map((day) => WEEKDAYS[day]).join(", ") || "No days listed"}
        </p>
        {!days.length && <p className="font-bold">This doctor has no available booking days.</p>}
        <div>
          <Button
            disabled={!days.length}
            href={days.length ? `/patient/find-doctors/${doctorId}/book` : undefined}
          >
            Choose a time <Icon name="arrow" size={17} />
          </Button>
        </div>
      </div>
    </>
  );
}
