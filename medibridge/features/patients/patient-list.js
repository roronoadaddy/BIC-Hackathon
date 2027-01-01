"use client";

import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Avatar, Heading, card } from "../../components/ui/primitives";
import { useDemo } from "../../components/providers/demo-store";
import { DEMO_OTHER_PATIENTS } from "../../constants/demo-data";
import { initialsOf } from "../../lib/utils";

export default function PatientList() {
  const { patient, appointments } = useDemo();
  const names = [
    ...new Set([
      patient,
      ...DEMO_OTHER_PATIENTS,
      ...appointments.filter((item) => item.doctor === 0).map((item) => item.patient),
    ]),
  ];

  return (
    <>
      <Heading title="Patients">
        Open a patient to review their demo reports and recovery trend.
      </Heading>
      <div className="grid gap-3 lg:grid-cols-2">
        {names.map((name) => (
          <Link
            className={`${card} flex min-h-16 items-center gap-3 p-4 text-left font-extrabold hover:bg-paper`}
            href={`/doctor/patients/${encodeURIComponent(name)}`}
            key={name}
          >
            <Avatar initials={initialsOf(name)} />
            {name}
            <Icon className="ml-auto" name="chevron" />
          </Link>
        ))}
      </div>
    </>
  );
}
