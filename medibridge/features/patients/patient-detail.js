"use client";

import Link from "next/link";
import { Empty, Heading, card, link } from "../../components/ui/primitives";
import Chart from "../../components/charts/pain-trend";
import VisitDetails from "../../components/shared/visit-details";
import { usePortal } from "../../components/providers/portal-store";
import { urgencyLabels, visitTime } from "../../lib/visit";

export default function PatientDetail() {
  const { selectedPatient: patientId, patients, checks, appointments, dayLabel } = usePortal();
  const patient = patients.find((item) => item.id === patientId);
  // Newest visit first: the store sorts appointments oldest first.
  const visits = patient
    ? appointments.filter((item) => item.patient_id === patient.id).reverse()
    : [];
  const chart = patient ? checks.filter((item) => item.patient_id === patient.id) : [];

  return (
    <>
      <Link className={link} href="/doctor/patients">
        ← Back to patients
      </Link>
      <Heading title={patient?.full_name ?? "Patient record"}>
        {patient && `Patient record${patient.city ? ` · ${patient.city}` : ""}`}
      </Heading>
      {!patient && <Empty>Select a patient from your list to view their record.</Empty>}
      <section className={`${card} mb-4 p-5`}>
        <h2 className="mb-3 text-lg font-extrabold">Visits</h2>
        {visits.length ? (
          <ul className="grid gap-4">
            {visits.map((visit) => (
              <li
                className="grid min-w-0 gap-2 border-line [&:not(:first-child)]:border-t [&:not(:first-child)]:pt-4"
                key={visit.id}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <strong>{visitTime(visit.starts_at)}</strong>
                  <span className="text-muted">{visit.status}</span>
                  {visit.appointment_intakes && (
                    <span className="font-bold">
                      Urgency ·{" "}
                      {urgencyLabels[visit.appointment_intakes.urgency] ?? "Not assessed"}
                    </span>
                  )}
                </div>
                {visit.appointment_intakes ? (
                  <>
                    <p className="break-words">
                      <strong>Main problem</strong> ·{" "}
                      {visit.appointment_intakes.main_problem || "Not submitted"}
                    </p>
                    <VisitDetails appointmentId={visit.id} />
                  </>
                ) : (
                  <p className="text-sm text-muted">
                    No booking information was shared with this visit.
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No visits yet.</Empty>
        )}
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} p-5`}>
          <h2 className="mb-3 text-lg font-extrabold">Reports</h2>
          <Empty>
            {patient
              ? "Reports and prescriptions are not stored in the patient record yet."
              : "No reports on file."}
          </Empty>
        </section>
        <section className={`${card} p-5`}>
          <h2 className="mb-3 text-lg font-extrabold">Recovery trend</h2>
          {chart.length ? (
            <>
              <Chart checks={chart} />
              <h3 className="mt-4 border-t border-line pt-3 font-extrabold">
                Recent check-ins
              </h3>
              <ul className="mt-2 grid gap-2">
                {chart
                  .slice()
                  .reverse()
                  .map((check) => (
                    <li className="border-line [&:not(:first-child)]:border-t [&:not(:first-child)]:pt-2" key={check.id}>
                      <p className="flex flex-wrap gap-x-3 font-bold">
                        <span>{dayLabel(check.day)}</span>
                        <span>{check.pain}/10 pain</span>
                        <span className="text-muted">
                          {check.temperature == null ? "No temperature" : `${check.temperature} °C`}
                        </span>
                      </p>
                      {check.notes && (
                        <p className="mt-0.5 break-words text-muted">{check.notes}</p>
                      )}
                    </li>
                  ))}
              </ul>
            </>
          ) : (
            <Empty>No check-ins yet.</Empty>
          )}
        </section>
      </div>
    </>
  );
}
