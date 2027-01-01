"use client";

import { useMemo, useState } from "react";
import DoctorBadge from "./doctor-badge";
import Icon from "./icon";
import {
  Avatar,
  Badge,
  Brand,
  Button,
  Empty,
  Heading,
  card,
  field,
} from "./primitives";
import { WEEKDAYS } from "../../constants/workspace";
import { initialsOf } from "../../lib/utils";
import { filterDoctors } from "../../lib/doctor-search";

export default function PublicDoctorDirectory({ doctors }) {
  const [query, setQuery] = useState("");

  const found = useMemo(() => filterDoctors(doctors ?? [], query), [doctors, query]);

  return (
    <main className="min-h-dvh bg-paper">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <Button href="/login" kind="outline">Log in</Button>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <Heading title="Find a doctor in Nepal">
          Browse approved professional profiles. Patient information and account emails are
          never included in this directory. Condition searches only filter by specialty; they are
          not diagnoses or medical advice.
        </Heading>
        <label className={`${card} mb-5 flex max-w-2xl items-center gap-3 px-4`}>
          <Icon name="search" />
          <input
            disabled={!doctors}
            aria-label="Search doctors by name, specialty or location"
            className={`${field} border-0`}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, specialty or location"
            type="search"
            value={query}
          />
        </label>

        {doctors === undefined ? (
          <p className={`${card} p-5 text-muted`} role="status">Loading doctor directory...</p>
        ) : doctors === null ? (
          <p className={`${card} border-rose p-5 text-ink`} role="alert">
            The doctor directory is temporarily unavailable. Reload to try again.
          </p>
        ) : found.length === 0 ? (
          <Empty>
            {doctors.length
              ? "No approved doctors match your search."
              : "There are no approved doctor profiles yet."}
          </Empty>
        ) : (
          <>
            <p className="mb-3 font-bold" role="status">
              {found.length} {found.length === 1 ? "doctor" : "doctors"}
            </p>
            <div className="grid gap-4 lg:grid-cols-2">
              {found.map((doctor) => {
                const terms = [
                  ...new Set(
                    String(doctor.keywords ?? "")
                      .split(",")
                      .map((term) => term.trim())
                      .filter(Boolean),
                  ),
                ];

                return (
                  <article className={`${card} grid min-w-0 gap-4 p-5`} key={doctor.id}>
                    <div className="flex items-center gap-3">
                      <Avatar
                        initials={initialsOf(doctor.full_name)}
                        size={56}
                        src={doctor.avatarUrl}
                      />
                      <div className="min-w-0">
                        <h2 className="text-lg font-extrabold">
                          {doctor.full_name || "Doctor"} <DoctorBadge approved={doctor.approved} />
                        </h2>
                        <p className="font-semibold text-muted">{doctor.specialty}</p>
                      </div>
                    </div>
                    <dl className="grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-muted">Qualifications</dt>
                        <dd className="font-semibold">{doctor.qualifications}</dd>
                      </div>
                      <div>
                        <dt className="text-muted">Practice</dt>
                        <dd className="font-semibold">{doctor.place}</dd>
                      </div>
                      <div>
                        <dt className="text-muted">City</dt>
                        <dd className="font-semibold">{doctor.city || "Not provided"}</dd>
                      </div>
                      <div>
                        <dt className="text-muted">Experience</dt>
                        <dd className="font-semibold">{doctor.years} years</dd>
                      </div>
                      <div>
                        <dt className="text-muted">Availability</dt>
                        <dd className="font-semibold">
                          {doctor.weekdays?.length
                            ? doctor.weekdays.map((day) => WEEKDAYS[day]).join(", ")
                            : "No days listed"}
                        </dd>
                      </div>
                    </dl>
                    {doctor.bio && (
                      <p className="text-sm leading-relaxed text-muted">{doctor.bio}</p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Badge tone={doctor.accepting ? "mint" : "neutral"}>
                        {doctor.accepting
                          ? "Accepting appointments"
                          : "Not accepting appointments"}
                      </Badge>
                      <Button href="/login" kind="outline">
                        Sign in to book <Icon name="arrow" size={17} />
                      </Button>
                    </div>
                    {terms.length > 0 && (
                      <div>
                        <p className="mb-2 text-sm font-bold">Specialty search labels</p>
                        <ul className="flex flex-wrap gap-2">
                          {terms.map((term) => (
                            <li
                              className="rounded-full bg-mist px-3 py-1 text-xs font-semibold"
                              key={`${doctor.id}-${term}`}
                            >
                              {term}
                            </li>
                          ))}
                        </ul>
                        <p className="mt-2 text-xs text-muted">
                          Search labels only; they are not diagnoses or medical advice.
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
