"use client";

import { useState } from "react";
import DoctorBadge from "../ui/doctor-badge";
import VisitDetails from "./visit-details";
import { urgencyLabels } from "../../lib/visit";
import Icon from "../ui/icon";
import { Avatar, Badge, Button, card } from "../ui/primitives";
import { usePortal } from "../providers/portal-store";

export function statusTone(status) {
  if (status === "Confirmed") return "mint";
  if (status === "Pending") return "blue";
  return "neutral";
}

export function AppointmentCard({ appointment, viewer, compact = false }) {
  const intake = appointment.appointment_intakes;
  const { updateAppointment, dayLabel, setSelectedPatient, patients } = usePortal();
  const [busy, setBusy] = useState(false);
  async function decide(next) {
    if (busy) return;
    setBusy(true);
    try { await updateAppointment(appointment.id, next); }
    finally { setBusy(false); }
  }
  const isDoctor = viewer === "doctor";

  return (
    <article className={compact ? "" : `${card} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar
            initials={isDoctor ? appointment.patientInitials : appointment.doctorInitials}
            src={isDoctor ? undefined : appointment.doctorAvatar}
            tone={isDoctor ? undefined : appointment.doctorTone}
          />
          <div className="min-w-0">
            <p className="font-extrabold">
              {isDoctor ? appointment.patientName : <>{appointment.doctorName} <DoctorBadge approved={appointment.doctorApproved} /></>}
            </p>
            <p className="mt-0.5 text-muted">{appointment.doctorSpecialty}</p>
          </div>
        </div>
        <Badge tone={statusTone(appointment.status)}>
          {appointment.status === "Confirmed" && <Icon name="check" size={12} />}
          {appointment.status}
        </Badge>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4 font-semibold">
        <span className="flex items-center gap-2">
          <Icon name="calendar" size={16} />
          {dayLabel(appointment.day)}
        </span>
        <span className="flex items-center gap-2">
          <Icon name="clock" size={16} />
          {appointment.time}
        </span>
        <span className="flex items-center gap-2 text-muted">
          <Icon name="pin" size={16} />
          {appointment.doctorPlace}
        </span>
      </div>
      {isDoctor && !compact && (
        <div className="mt-4 grid min-w-0 gap-2 border-t border-line pt-4">
          <p className="font-bold">Urgency · {urgencyLabels[intake?.urgency] ?? "Not assessed"}</p>
          <p className="whitespace-pre-wrap break-words"><strong>Main problem</strong> · {intake?.main_problem || "Not submitted"}</p>
          {intake ? <VisitDetails appointmentId={appointment.id} /> : (
            <p className="text-sm text-muted">No booking information was shared with this appointment.</p>
          )}
        </div>
      )}
      {busy && <p role="status">Saving decision…</p>}
      {!compact && (
        <div className="mt-4 flex flex-wrap gap-2">
          {isDoctor && appointment.upcoming && appointment.status === "Pending" && (
            <>
              <Button disabled={busy} onClick={() => decide("Confirmed")}>
                Accept
              </Button>
              <Button kind="outline" disabled={busy} onClick={() => decide("Declined")}>
                Decline
              </Button>
            </>
          )}
          {isDoctor && patients.some(patient => patient.id === appointment.patient_id) && (
            <Button href="/doctor/patients/record" onClick={() => setSelectedPatient(appointment.patient_id)} kind="outline">
              Patient record
            </Button>
          )}
          {!isDoctor && appointment.upcoming && ["Confirmed", "Pending"].includes(appointment.status) && (
            <Button kind="outline" disabled={busy} onClick={() => decide("Cancelled")}>
              Cancel appointment
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
