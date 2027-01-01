"use client";

import { useEffect, useMemo, useState } from "react";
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
import { createClient } from "../../lib/supabase/client";
import {
  DOCTOR_AVATAR_BUCKET,
  WEEKDAYS,
} from "../../constants/workspace";
import { initialsOf } from "../../lib/utils";

export default function PublicDoctorDirectory() {
  const [doctors, setDoctors] = useState([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDirectory() {
      try {
        const supabase = createClient();
        const { data, error: queryError } = await supabase.rpc("public_doctor_directory");
        if (queryError) throw queryError;
        if (!active) return;

        const avatars = supabase.storage.from(DOCTOR_AVATAR_BUCKET);
        setDoctors((data ?? []).map((doctor) => ({
          ...doctor,
          // The directory RPC only returns admin-approved doctor profiles.
          approved: true,
          avatarUrl: doctor.avatar_path
            ? avatars.getPublicUrl(doctor.avatar_path).data.publicUrl
            : null,
        })));
        setStatus("ready");
      } catch (caught) {
        if (!active) return;
        setError(
          caught instanceof Error
            ? caught.message
            : "The doctor directory could not be loaded. Please try again.",
        );
        setStatus("error");
      }
    }

    loadDirectory();
    return () => {
      active = false;
    };
  }, []);

  const found = useMemo(() => {
    const search = query.trim().toLowerCase();
    return doctors.filter((doctor) =>
      [
        doctor.full_name,
        doctor.city,
        doctor.specialty,
        doctor.place,
        doctor.keywords,
        doctor.qualifications,
      ].some((value) => String(value ?? "").toLowerCase().includes(search)),
    );
  }, [doctors, query]);

  return (
    <main className="min-h-dvh bg-paper">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <Button href="/login" kind="outline">Log in</Button>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <Heading title="Find a doctor">
        Browse approved professional profiles. Patient information and account emails are
        never included in this directory.
      </Heading>
      <label className={`${card} mb-5 flex max-w-2xl items-center gap-3 px-4`}>
        <Icon name="search" />
        <input
          aria-label="Search doctors by name, specialty or location"
          className={`${field} border-0`}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Name, specialty or location"
          type="search"
          value={query}
        />
      </label>

      {status === "loading" ? (
        <p className={`${card} p-5 text-muted`} role="status">Loading doctor directory...</p>
      ) : status === "error" ? (
        <p className={`${card} border-rose p-5 text-ink`} role="alert">
          Doctor directory unavailable: {error}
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
                    .split(/[,\s]+/)
                    .filter(Boolean),
                ),
              ];

              return (
                <article className={`${card} grid gap-4 p-5`} key={doctor.id}>
                  <div className="flex items-center gap-3">
                    <Avatar
                      initials={initialsOf(doctor.full_name)}
                      size={56}
                      src={doctor.avatarUrl}
                    />
                    <div>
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
                      <p className="mb-2 text-sm font-bold">Areas of care</p>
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
