"use client";

import { authenticatedFetch } from "../../../lib/supabase/client";
import { useState } from "react";
import DoctorBadge from "../../../components/ui/doctor-badge";
import {
  Avatar,
  Badge,
  Button,
  Empty,
  card,
  field,
} from "../../../components/ui/primitives";
import { usePortal } from "../../../components/providers/portal-store";
import { WEEKDAYS } from "../../../constants/workspace";

function DoctorField({ label, children, className = "" }) {
  return (
    <label className={`grid gap-2 text-sm font-bold ${className}`}>
      {label}
      {children}
    </label>
  );
}

export default function DoctorList() {
  const { doctors, approveDoctor, reload } = usePortal();
  const [updatingId, setUpdatingId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState(null);

  async function addDoctor(event) {
    event.preventDefault();
    if (creating) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    if (formData.getAll("weekdays").length === 0) {
      setFeedback({ type: "error", message: "Choose at least one working day." });
      return;
    }

    setCreating(true);
    setFeedback(null);

    try {
      const response = await authenticatedFetch("/api/admin/doctors", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "The doctor profile could not be saved.");
      }

      form.reset();
      await reload();
      setFeedback({ type: "success", message: result.message });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "The doctor profile could not be saved. Please try again.",
      });
    } finally {
      setCreating(false);
    }
  }

  async function toggleApproval(doctor) {
    setUpdatingId(doctor.id);
    await approveDoctor(doctor.id, !doctor.approved);
    setUpdatingId(null);
  }

  const search = query.trim().toLowerCase();
  const visibleDoctors = doctors.filter((doctor) =>
    [
      doctor.name,
      doctor.city,
      doctor.specialty,
      doctor.place,
      doctor.qualifications,
      doctor.keywords,
    ].some((value) => String(value ?? "").toLowerCase().includes(search)),
  );
  const approvedCount = doctors.filter((doctor) => doctor.approved).length;
  const acceptingCount = doctors.filter((doctor) => doctor.accepting).length;

  return (
    <div className="grid gap-6">
      <section className={`${card} grid gap-5 p-5 sm:p-6`}>
        <div>
          <h2 className="text-xl font-extrabold">Add a doctor</h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">
            Create a professional profile and send a secure sign-in invitation.
            Existing doctor accounts can be updated without another invite.
            Patient accounts cannot be converted, and doctor emails stay private.
          </p>
        </div>

        <form className="grid gap-4" onSubmit={addDoctor}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <DoctorField label="Full name">
              <input
                autoComplete="name"
                className={field}
                maxLength={100}
                minLength={2}
                name="fullName"
                required
              />
            </DoctorField>
            <DoctorField label="Doctor's email">
              <input
                autoComplete="email"
                className={field}
                maxLength={254}
                name="email"
                required
                type="email"
              />
            </DoctorField>
            <DoctorField label="City or municipality">
              <input className={field} maxLength={100} name="city" required />
            </DoctorField>
            <DoctorField label="Specialty">
              <input
                className={field}
                maxLength={100}
                name="specialty"
                placeholder="For example, General Physician"
                required
              />
            </DoctorField>
            <DoctorField label="Workplace or practice">
              <input
                className={field}
                maxLength={180}
                name="place"
                placeholder="Clinic or hospital"
                required
              />
            </DoctorField>
            <DoctorField label="Years of experience">
              <input
                className={field}
                max={80}
                min={0}
                name="years"
                required
                step={1}
                type="number"
              />
            </DoctorField>
            <DoctorField label="Qualifications">
              <input
                className={field}
                maxLength={240}
                name="qualifications"
                placeholder="For example, MBBS, MD"
                required
              />
            </DoctorField>
            <DoctorField label="Search terms" className="sm:col-span-2">
              <input
                className={field}
                maxLength={300}
                name="keywords"
                placeholder="Services and areas of care, separated by commas"
              />
            </DoctorField>
          </div>

          <DoctorField label="Professional introduction">
            <textarea
              className={`${field} min-h-24`}
              maxLength={1500}
              name="bio"
              placeholder="A short introduction patients can read."
              rows={3}
            />
          </DoctorField>

          <fieldset>
            <legend className="mb-2 text-sm font-bold">Typical availability</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {WEEKDAYS.map((day, weekday) => (
                <label className="flex min-h-10 items-center gap-2 text-sm" key={day}>
                  <input
                    className="size-4 accent-[#176b67]"
                    name="weekdays"
                    type="checkbox"
                    value={weekday}
                  />
                  {day}
                </label>
              ))}
            </div>
            <p className="mt-1 text-xs text-muted">
              Select at least one day so patients can request appointments.
            </p>
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex min-h-12 items-center gap-3 rounded-xl bg-paper px-3 text-sm font-semibold">
              <input
                className="size-4 accent-[#176b67]"
                defaultChecked
                name="accepting"
                type="checkbox"
              />
              Accepting appointment requests
            </label>
            <label className="flex min-h-12 items-center gap-3 rounded-xl bg-paper px-3 text-sm font-semibold">
              <input
                className="size-4 accent-[#176b67]"
                name="approved"
                type="checkbox"
              />
              Approve and publish this profile now
            </label>
          </div>

          <DoctorField label="Profile photo (optional, public)">
            <input
              accept="image/jpeg,image/png,image/webp"
              className={`${field} file:mr-3 file:rounded-lg file:border-0 file:bg-mist file:px-3 file:py-2 file:font-bold`}
              name="photo"
              type="file"
            />
            <span className="text-xs font-normal text-muted">
              JPEG, PNG or WebP; maximum 5 MB. Avoid including other people in the image.
            </span>
          </DoctorField>

          {feedback && (
            <p
              className={`rounded-xl p-3 text-sm ${
                feedback.type === "error" ? "bg-[#ffe2ec]" : "bg-[#d6faf2]"
              }`}
              role={feedback.type === "error" ? "alert" : "status"}
            >
              {feedback.message}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button disabled={creating} type="submit">
              {creating ? "Creating doctor..." : "Create doctor and send invite"}
            </Button>
            <span className="text-xs text-muted">
              New accounts receive a password setup link by email.
            </span>
          </div>
        </form>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          ["Doctor profiles", doctors.length],
          ["Approved and public", approvedCount],
          ["Accepting appointments", acceptingCount],
        ].map(([label, value]) => (
          <div className={`${card} p-4`} key={label}>
            <p className="text-sm font-semibold text-muted">{label}</p>
            <p className="mt-1 text-2xl font-extrabold">{value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold">Doctor directory</h2>
            <p className="mt-1 text-sm text-muted">
              Review public profiles, availability and appointment status.
            </p>
          </div>
          <label className="grid w-full gap-1 text-sm font-semibold sm:max-w-sm">
            Search doctors
            <input
              className={field}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, specialty or location"
              type="search"
              value={query}
            />
          </label>
        </div>

        {visibleDoctors.length === 0 ? (
          <Empty>
            {doctors.length
              ? "No doctors match this search."
              : "No doctors yet. Add the first professional profile above."}
          </Empty>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {visibleDoctors.map((doctor) => {
              const profileComplete = [
                doctor.specialty,
                doctor.place,
                doctor.qualifications,
              ].every((value) => value?.trim() && value.toLowerCase() !== "not provided");

              return (
                <article className={`${card} grid content-start gap-4 p-5`} key={doctor.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        initials={doctor.initials}
                        size={56}
                        src={doctor.avatarUrl}
                        tone={doctor.tone}
                      />
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-extrabold">{doctor.name} <DoctorBadge approved={doctor.approved} /></h3>
                        <p className="text-sm font-semibold text-muted">{doctor.specialty}</p>
                        <p className="mt-0.5 text-sm text-muted">
                          {doctor.city || "City not provided"}
                        </p>
                      </div>
                    </div>
                    <div className="grid shrink-0 justify-items-end gap-2">
                      <Badge tone={doctor.approved ? "mint" : "rose"}>
                        {doctor.approved
                          ? "Public"
                          : profileComplete
                            ? "Needs approval"
                            : "Incomplete"}
                      </Badge>
                      <Badge tone={doctor.accepting ? "blue" : "neutral"}>
                        {doctor.accepting ? "Taking requests" : "Requests paused"}
                      </Badge>
                    </div>
                  </div>

                  <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-muted">Practice</dt>
                      <dd className="font-semibold">{doctor.place}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Experience</dt>
                      <dd className="font-semibold">{doctor.years} years</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-muted">Qualifications</dt>
                      <dd className="font-semibold">{doctor.qualifications || "Not provided"}</dd>
                    </div>
                    {doctor.weekdays.length > 0 && (
                      <div className="sm:col-span-2">
                        <dt className="text-muted">Available</dt>
                        <dd className="font-semibold">
                          {doctor.weekdays.map((weekday) => WEEKDAYS[weekday]).join(", ")}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {doctor.bio && (
                    <p className="line-clamp-3 text-sm leading-relaxed text-muted">
                      {doctor.bio}
                    </p>
                  )}
                  {doctor.keywords && (
                    <p className="text-xs text-muted">Search terms: {doctor.keywords}</p>
                  )}

                  <div className="border-t border-line pt-3">
                    <Button
                      disabled={updatingId === doctor.id || (!profileComplete && !doctor.approved)}
                      kind={doctor.approved ? "outline" : "primary"}
                      onClick={() => toggleApproval(doctor)}
                    >
                      {updatingId === doctor.id
                        ? "Saving..."
                        : doctor.approved
                          ? "Unpublish profile"
                          : "Approve and publish"}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
