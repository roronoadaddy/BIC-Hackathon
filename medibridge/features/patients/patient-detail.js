"use client";

import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Empty, Heading, card, link } from "../../components/ui/primitives";
import Chart from "../../components/charts/pain-trend";
import { useDemo } from "../../components/providers/demo-store";

export default function PatientDetail({ patientName }) {
  const { patient, patientCity, checks } = useDemo();
  const isDemoPatient = patientName === patient;

  return (
    <>
      <Link className={link} href="/doctor/patients">
        ← Back to patients
      </Link>
      <Heading title={patientName}>
        Fictional patient record{isDemoPatient ? ` · ${patientCity}` : ""}
      </Heading>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} p-5`}>
          <h2 className="mb-3 text-lg font-extrabold">Reports</h2>
          {isDemoPatient ? (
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
          {isDemoPatient ? (
            <>
              <Chart checks={checks} />
              <p className="mt-4 break-words text-muted">
                Latest note: {checks.at(-1)?.notes || "None recorded"}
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
