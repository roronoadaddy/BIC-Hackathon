"use client";

import Link from "next/link";
import DoctorBadge from "../../components/ui/doctor-badge";
import Icon from "../../components/ui/icon";
import { Avatar, Badge, Button, Heading, card, link } from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";
import { WEEKDAYS } from "../../constants/workspace";
import { bookableDays } from "./booking-days";

export default function DoctorProfile({ doctorId }) {
  const { doctorById, today } = usePortal();
  const doctor = doctorById(doctorId);
  const days = doctor ? bookableDays(doctor, today) : [];
  const searchTerms = [
    ...new Set(doctor?.keywords?.split(",").map((term) => term.trim()).filter(Boolean) ?? []),
  ];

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
      <Heading title={<>{doctor.name} <DoctorBadge approved={doctor.approved} /></>}>{doctor.specialty}</Heading>
      <div className={`${card} grid max-w-2xl gap-4 p-6`}>
        <Avatar
          initials={doctor.initials}
          size={56}
          src={doctor.avatarUrl}
          tone={doctor.tone}
        />
        <p><strong>{doctor.years} years of experience</strong></p>
        <p>{doctor.place}{doctor.city ? ` · ${doctor.city}` : ""}</p>
        <p><strong>Qualifications:</strong> {doctor.qualifications}</p>
        {doctor.bio && <p className="leading-relaxed text-muted">{doctor.bio}</p>}
        <Badge tone={doctor.accepting ? "mint" : "neutral"}>
          {doctor.accepting ? "Accepting new appointments" : "Not accepting new appointments"}
        </Badge>
        <p className="text-muted">
          Typical schedule:{" "}
          {doctor.weekdays.map((day) => WEEKDAYS[day]).join(", ") || "No days listed"}
        </p>
        {searchTerms.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-bold">Specialty search labels</p>
            <ul className="flex flex-wrap gap-2">
              {searchTerms.map((term) => (
                <li className="rounded-full bg-mist px-3 py-1 text-sm font-semibold" key={term}>
                  {term}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted">
              Search labels only; they are not diagnoses or medical advice.
            </p>
          </div>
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
