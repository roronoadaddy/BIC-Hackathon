"use client";

import { usePortal } from "../../components/providers/portal-store";
import { Badge, Button, Empty, card } from "../../components/ui/primitives";

export default function FlaggedCheckIns({ patients = [] }) {
  const { setSelectedPatient } = usePortal();
  return (
    <div className="mt-2 grid gap-3">
      {patients.length ? (
        patients.map((patient) => (
          <div className={`${card} grid gap-3 p-5`} key={patient.id}>
            <Badge tone="blue">Follow-up suggested</Badge>
            <strong>{patient.full_name}</strong>
            <p className="text-muted">
              One or more check-ins reported pain of 7/10 or higher or a temperature of
              at least 38 °C.
            </p>
            <div>
              <Button href="/doctor/patients/record" onClick={() => setSelectedPatient(patient.id)} kind="outline">
                Review patient
              </Button>
            </div>
          </div>
        ))
      ) : (
        <Empty>No flagged check-ins.</Empty>
      )}
    </div>
  );
}
