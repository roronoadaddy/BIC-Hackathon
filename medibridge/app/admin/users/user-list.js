"use client";

import { Fragment, useState } from "react";
import DoctorBadge from "../../../components/ui/doctor-badge";
import { Badge, Button, Empty, card, field } from "../../../components/ui/primitives";
import { usePortal } from "../../../components/providers/portal-store";

const roles = [
  ["patient", "Patient"],
  ["emergency", "Emergency staff"],
  ["admin", "Admin"],
];

function dateLabel(value) {
  if (!value) return "Unknown";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));
}

function timeLabel(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(value));
}

function PatientHistory({ profile, appointments, checks }) {
  const patientAppointments = appointments.filter(
    (appointment) => appointment.patient_id === profile.id,
  );
  const patientChecks = checks
    .filter((check) => check.patient_id === profile.id)
    .sort((a, b) => b.recorded_on.localeCompare(a.recorded_on));

  return (
    <div className="grid gap-4 rounded-xl bg-paper p-4 sm:p-5">
      <section>
        <h3 className="text-base font-extrabold">Patient profile</h3>
        <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">Name</dt>
            <dd className="font-semibold">{profile.full_name || "Unnamed patient"}</dd>
          </div>
          <div>
            <dt className="text-muted">City</dt>
            <dd className="font-semibold">{profile.city || "Not provided"}</dd>
          </div>
          <div>
            <dt className="text-muted">Joined</dt>
            <dd className="font-semibold">
              {profile.created_at ? timeLabel(profile.created_at) : "Unknown"}
            </dd>
          </div>
        </dl>
      </section>

      <section>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-base font-extrabold">Appointments</h3>
          <span className="text-sm text-muted">{patientAppointments.length} records</span>
        </div>
        {patientAppointments.length ? (
          <ul className="mt-2 grid gap-2">
            {patientAppointments.map((appointment) => (
              <li
                className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white p-3"
                key={appointment.id}
              >
                <span className="font-semibold">{timeLabel(appointment.starts_at)}</span>
                <span className="text-sm text-muted">with {appointment.doctorName} <DoctorBadge approved={appointment.doctorApproved} /></span>
                <Badge
                  tone={
                    appointment.status === "Confirmed"
                      ? "mint"
                      : appointment.status === "Declined" || appointment.status === "Cancelled"
                        ? "rose"
                        : "blue"
                  }
                >
                  {appointment.status}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">No appointment history.</p>
        )}
      </section>

      <section>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-base font-extrabold">Recovery check-ins</h3>
          <span className="text-sm text-muted">{patientChecks.length} records</span>
        </div>
        {patientChecks.length ? (
          <ul className="mt-2 grid gap-2">
            {patientChecks.map((check) => (
              <li className="rounded-xl border border-line bg-white p-3" key={check.id}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <strong>{dateLabel(check.recorded_on)}</strong>
                  <span>Pain: {check.pain}/10</span>
                  <span>Temperature: {check.temperature == null ? "Not recorded" : `${check.temperature} °C`}</span>
                </div>
                <p className="mt-1 break-words text-sm text-muted">
                  {check.notes || "No note recorded."}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">No recovery check-ins.</p>
        )}
      </section>
    </div>
  );
}

export default function UserList() {
  const { profiles, appointments, checks, setUserRole } = usePortal();
  const [draftRoles, setDraftRoles] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [openPatientId, setOpenPatientId] = useState(null);
  const users = [...profiles].sort((a, b) =>
    (a.full_name ?? "").localeCompare(b.full_name ?? ""),
  );

  async function saveRole(profile) {
    const nextRole = draftRoles[profile.id] ?? profile.role;
    if (savingId || nextRole === profile.role) return;

    setSavingId(profile.id);
    const saved = await setUserRole(profile.id, nextRole);
    if (saved) {
      setDraftRoles((current) => ({ ...current, [profile.id]: nextRole }));
    }
    setSavingId(null);
  }

  if (users.length === 0) {
    return <Empty>No user profiles found.</Empty>;
  }

  return (
    <div className={`${card} overflow-hidden`}>
      <div className="border-b border-line bg-paper px-4 py-4 sm:px-5">
        <p className="font-bold">People and access</p>
        <p className="mt-1 text-sm text-muted">
          Role changes are checked by the database. Admins can open full patient records;
          assigned doctors see limited identity and recovery data after a confirmed visit.
          Create doctor accounts in the Doctors section.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left">
          <thead className="bg-white text-sm text-muted">
            <tr>
              <th className="px-4 py-3 font-bold" scope="col">User</th>
              <th className="px-4 py-3 font-bold" scope="col">Access role</th>
              <th className="px-4 py-3 font-bold" scope="col">Joined</th>
              <th className="px-4 py-3 font-bold" scope="col">Patient record</th>
            </tr>
          </thead>
          <tbody>
            {users.map((profile) => {
              const selectedRole = draftRoles[profile.id] ?? profile.role;
              const isSaving = savingId === profile.id;
              const isOpen = openPatientId === profile.id;

              return (
                <Fragment key={profile.id}>
                  <tr className="border-t border-line">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{profile.full_name || "Unnamed user"}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {profile.city || "Location not provided"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="sr-only" htmlFor={`role-${profile.id}`}>
                          Role for {profile.full_name || "unnamed user"}
                        </label>
                        <select
                          className={`${field} min-h-10 max-w-44 py-1`}
                          disabled={Boolean(savingId)}
                          id={`role-${profile.id}`}
                          onChange={(event) =>
                            setDraftRoles((current) => ({
                              ...current,
                              [profile.id]: event.target.value,
                            }))
                          }
                          value={selectedRole}
                        >
                          {(profile.role === "doctor"
                            ? [...roles, ["doctor", "Doctor"]]
                            : roles
                          ).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </select>
                        <Button
                          disabled={Boolean(savingId) || selectedRole === profile.role}
                          kind="outline"
                          onClick={() => saveRole(profile)}
                        >
                          {isSaving ? "Saving..." : "Save"}
                        </Button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted">
                      {profile.created_at
                        ? new Date(profile.created_at).toLocaleDateString()
                        : "Unknown"}
                    </td>
                    <td className="px-4 py-3">
                      {profile.role === "patient" ? (
                        <Button
                          aria-expanded={isOpen}
                          kind="outline"
                          onClick={() => setOpenPatientId(isOpen ? null : profile.id)}
                        >
                          {isOpen ? "Hide history" : "View history"}
                        </Button>
                      ) : (
                        <Badge tone="neutral">Not a patient</Badge>
                      )}
                    </td>
                  </tr>
                  {profile.role === "patient" && isOpen && (
                    <tr className="border-t border-line">
                      <td className="px-4 py-4 sm:px-5" colSpan={4}>
                        <PatientHistory
                          appointments={appointments}
                          checks={checks}
                          profile={profile}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
