"use client";

import { useState } from "react";
import DoctorBadge from "../../components/ui/doctor-badge";
import Icon from "../../components/ui/icon";
import { Avatar, Badge, Button, Empty, Heading, card } from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";

const suggestions = ["Fever", "Skin rash", "Palpitations"];

export default function DoctorSearch() {
  const { doctors } = usePortal();
  const [query, setQuery] = useState("");

  const found = doctors.filter((doctor) =>
    [
      doctor.name,
      doctor.specialty,
      doctor.keywords,
      doctor.place,
      doctor.qualifications,
    ].some((text) =>
      String(text ?? "").toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );

  return (
    <>
      <Heading title="Find a doctor">
        Search by symptom, specialty, doctor or location. Search is not medical advice.
      </Heading>
      <label className={`${card} flex max-w-2xl items-center gap-3 px-4`}>
        <Icon name="search" />
        <input
          aria-label="Search doctors and symptoms"
          className="min-h-12 w-full rounded-xl outline-none"
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Try fever, skin rash or Kathmandu"
          type="search"
          value={query}
        />
      </label>
      <div className="my-4 flex flex-wrap gap-2">
        {suggestions.map((suggestion) => (
          <button
            aria-pressed={query === suggestion}
            className={`${card} min-h-11 px-3 font-bold aria-pressed:bg-mist`}
            key={suggestion}
            onClick={() => setQuery(query === suggestion ? "" : suggestion)}
            type="button"
          >
            {suggestion}
          </button>
        ))}
      </div>
      <p className="mb-3 font-bold" role="status">
        {found.length} {found.length === 1 ? "doctor" : "doctors"} found
      </p>
      {found.length ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {found.map((doctor) => (
            <article className={`${card} grid gap-3 p-5`} key={doctor.id}>
              <Avatar
                initials={doctor.initials}
                src={doctor.avatarUrl}
                tone={doctor.tone}
              />
              <div>
                <h2 className="text-lg font-extrabold">{doctor.name} <DoctorBadge approved={doctor.approved} /></h2>
                <p className="text-muted">{doctor.specialty}</p>
              </div>
              <p className="flex items-center gap-2">
                <Icon name="pin" size={17} />
                {doctor.place}
              </p>
              {doctor.city && doctor.city !== doctor.place && (
                <p className="text-sm text-muted">Based in {doctor.city}</p>
              )}
              <p className="text-sm text-muted">{doctor.years} years of experience</p>
              <Badge tone={doctor.accepting ? "mint" : "neutral"}>
                {doctor.accepting ? "Taking appointments" : "Unavailable"}
              </Badge>
              <Button href={`/patient/find-doctors/${doctor.id}`} kind="outline">
                View profile <Icon name="arrow" size={17} />
              </Button>
            </article>
          ))}
        </div>
      ) : (
        <Empty>No doctors match this search. Try a different symptom or location.</Empty>
      )}
    </>
  );
}
