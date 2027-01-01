"use client";

import { useRouter } from "next/navigation";
import Icon from "../ui/icon";
import { Avatar, Badge, Button, card } from "../ui/primitives";
import { useDemo } from "../providers/demo-store";
import { DEMO_DOCTORS } from "../../constants/demo-data";
import { initialsOf } from "../../lib/utils";

export function statusTone(status) {
  if (status === "Confirmed") return "mint";
  if (status === "Pending") return "blue";
  return "neutral";
}

export function AppointmentCard({ appointment, viewer, compact = false, onReviewPatient }) {
  const router = useRouter();
  const { updateAppointment, patient, dayLabel } = useDemo();
  const doctor = DEMO_DOCTORS[appointment.doctor];
  const isDoctor = viewer === "doctor";

  return (
    <article className={compact ? "" : `${card} p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar
            initials={isDoctor ? initialsOf(appointment.patient) : doctor.initials}
            tone={doctor.tone}
          />
          <div>
            <p className="font-extrabold">{isDoctor ? appointment.patient : doctor.name}</p>
            <p className="mt-0.5 text-muted">{doctor.spec}</p>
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
          {doctor.place}
        </span>
      </div>
      {!compact && (
        <div className="mt-4 flex flex-wrap gap-2">
          {isDoctor && appointment.status === "Pending" && (
            <>
              <Button onClick={() => updateAppointment(appointment.id, "Confirmed")}>
                Accept
              </Button>
              <Button kind="outline" onClick={() => updateAppointment(appointment.id, "Declined")}>
                Decline
              </Button>
            </>
          )}
          {isDoctor && (
            <Button
              kind="outline"
              onClick={() =>
                onReviewPatient
                  ? onReviewPatient(appointment.patient)
                  : router.push(
                      `/doctor/patients/${encodeURIComponent(appointment.patient)}`,
                    )
              }
            >
              Patient details
            </Button>
          )}
          {!isDoctor &&
            ["Confirmed", "Pending"].includes(appointment.status) &&
            appointment.patient === patient && (
              <Button kind="outline" onClick={() => updateAppointment(appointment.id, "Cancelled")}>
                Cancel appointment
              </Button>
            )}
        </div>
      )}
    </article>
  );
}
