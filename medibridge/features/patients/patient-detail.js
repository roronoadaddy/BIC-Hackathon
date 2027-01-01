"use client";

import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Empty, Heading, card, link } from "../../components/ui/primitives";
import Chart from "../../components/charts/pain-trend";
import { usePortal } from "../../components/providers/portal-store";

export default function PatientDetail({ patientId }) {
  const { patients, checks } = usePortal();
  const patient = patients.find((item) => item.id === patientId);
  const chart = patient ? checks.filter((item) => item.patient_id === patient.id) : [];

  return (
    <>
      <Link className={link} href="/doctor/patients">
        ← Back to patients
      </Link>
      <Heading title={patient?.full_name ?? "Patient record"}>
        {patient && `Fictional patient record${patient.city ? ` · ${patient.city}` : ""}`}
      </Heading>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} p-5`}>
          <h2 className="mb-3 text-lg font-extrabold">Reports</h2>
          {patient ? (
            <details>
              <summary className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-mist px-3 font-bold">
                <Icon name="file" /> Sample blood count{" "}
                <Icon className="ml-auto" name="down" />
              </summary>
              <p className="mt-3 text-muted">
                Fictional hemoglobin result: 10.8 g/dL, flagged low by the sample lab. No
                real record is stored.
              </p>
            </details>
          ) : (
            <Empty>No reports on file.</Empty>
          )}
        </section>
        <section className={`${card} p-5`}>
          <h2 className="mb-3 text-lg font-extrabold">Recovery trend</h2>
          {chart.length ? (
            <>
              <Chart checks={chart} />
              <p className="mt-4 break-words text-muted">
                Latest note: {chart.at(-1)?.notes || "None recorded"}
              </p>
            </>
          ) : (
            <Empty>No check-ins yet.</Empty>
          )}
        </section>
      </div>
    </>
  );
}
