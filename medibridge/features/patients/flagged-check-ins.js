"use client";

import { Badge, Button, Empty, card } from "../../components/ui/primitives";

export default function FlaggedCheckIns({ patientName }) {
  return (
    <div className="mt-2">
      {patientName ? (
        <div className={`${card} grid gap-3 p-5`}>
          <Badge tone="blue">Follow-up suggested</Badge>
          <strong>{patientName}</strong>
          <p className="text-muted">
            One or more demo check-ins reported pain of 7/10 or higher or a temperature of
            at least 38 °C.
          </p>
          <div>
            <Button
              href={`/doctor/patients/${encodeURIComponent(patientName)}`}
              kind="outline"
            >
              Review patient
            </Button>
          </div>
        </div>
      ) : (
        <Empty>No flagged check-ins.</Empty>
      )}
    </div>
  );
}
