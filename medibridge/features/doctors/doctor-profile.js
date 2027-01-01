"use client";

import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Avatar, Button, Heading, card, link } from "../../components/ui/primitives";
import { useDemo } from "../../components/providers/demo-store";
import { DEMO_DOCTORS, DEMO_WEEKDAYS } from "../../constants/demo-data";
import { bookableDays } from "./booking-days";

export default function DoctorProfile({ doctorId }) {
  const { available, schedule, weekdayOf } = useDemo();
  const doctor = DEMO_DOCTORS[doctorId];
  const days = bookableDays(doctorId, available, schedule, weekdayOf);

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

  return (
    <>
      <Link className={link} href="/patient/find-doctors">
        ← Back to doctors
      </Link>
      <Heading title={doctor.name}>{doctor.spec}</Heading>
      <div className={`${card} grid max-w-2xl gap-4 p-6`}>
        <Avatar initials={doctor.initials} tone={doctor.tone} />
        <p>
          <strong>{doctor.years} years’ experience</strong> · {doctor.place}
        </p>
        <p>
          Consultations are available in Nepali and English. This fictional profile is for
          prototype use.
        </p>
        {doctorId === 0 && (
          <p className="text-muted">
            Typical schedule:{" "}
            {DEMO_WEEKDAYS.filter((day) => schedule.includes(day)).join(", ") ||
              "No days listed"}
          </p>
        )}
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
