"use client";

import Link from "next/link";
import Icon from "../../components/ui/icon";
import { Avatar, Empty, Heading, card } from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";
import { initialsOf } from "../../lib/utils";

export default function PatientList() {
  const { patients } = usePortal();

  return (
    <>
      <Heading title="Patients">
        Open a patient to review their reports and recovery trend.
      </Heading>
      {patients.length === 0 ? (
        <Empty>No patients yet. Someone appears here once they book with you.</Empty>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {patients.map((patient) => (
            <Link
              className={`${card} flex min-h-16 items-center gap-3 p-4 text-left font-extrabold hover:bg-paper`}
              href={`/doctor/patients/${patient.id}`}
              key={patient.id}
            >
              <Avatar initials={initialsOf(patient.full_name)} />
              {patient.full_name}
              <Icon className="ml-auto" name="chevron" />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
