"use client";

import { useState } from "react";
import Icon from "../../components/ui/icon";
import {
  Badge,
  Button,
  Empty,
  Heading,
  Input,
  Tile,
  card,
} from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";
import { fieldValue, formSubmit } from "../../lib/forms";

const steps = ["Request received", "Ambulance assigned", "Arrived at pickup"];
const stageLabels = [...steps, "Completed"];

function RequestCard({ request, canAdvance, onAdvance }) {
  return (
    <section className={`${card} grid gap-4 p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-extrabold">Pickup location</h2>
          <p className="mt-1 break-words">{request.location}</p>
        </div>
        <Badge tone={request.stage === 3 ? "mint" : "rose"}>
          {stageLabels[request.stage] ?? "Unknown status"}
        </Badge>
      </div>
      <ol className="grid gap-2">
        {steps.map((step, index) => {
          const done = request.stage > index;
          const current = request.stage === index && request.stage < 3;
          return (
            <li
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 ${
                done ? "bg-[#ffe2ec]" : current ? "bg-mist" : "bg-paper"
              }`}
              key={step}
            >
              <Icon name={done ? "check" : "clock"} size={18} />
              <span className="font-bold">{step}</span>
              <span className="ml-auto text-muted">
                {done ? "Complete" : current ? "Current" : "Waiting"}
              </span>
            </li>
          );
        })}
      </ol>
      {canAdvance && request.stage < 3 && (
        <Button kind="danger" onClick={() => onAdvance(request)}>
          Advance demo status
        </Button>
      )}
    </section>
  );
}

export default function EmergencyDemo({
  title = "Emergency assistance",
  description = "Practice the ambulance request flow without contacting a dispatcher.",
  note,
  view = "patient",
}) {
  const {
    requireOnline,
    emergencyRequests,
    createEmergencyRequest,
    advanceEmergencyRequest,
  } = usePortal();
  const [reviewLocation, setReviewLocation] = useState(null);
  const isPatient = view === "patient";

  return (
    <>
      <Heading title={title}>{description}</Heading>
      <div className="mb-4 flex items-center gap-3 rounded-xl bg-[#ffe2ec] p-4 font-extrabold">
        <Tile icon="ambulance" tone="bg-rose" />
        Demo only. In a real emergency call 102.
      </div>
      {note && <p className="mb-4 max-w-2xl text-muted">{note}</p>}

      {isPatient ? (
        <>
          {reviewLocation === null ? (
            <form
              className={`${card} grid max-w-2xl gap-4 p-5`}
              onSubmit={formSubmit((data) => {
                if (!requireOnline()) return;
                setReviewLocation(fieldValue(data, "location").trim());
              })}
            >
              <h2 className="text-lg font-extrabold">Request a demo ambulance</h2>
              <Input
                label="Sample pickup location"
                name="location"
                placeholder="e.g. Patan Dhoka, Lalitpur"
              />
              <Button kind="danger" type="submit">
                Review demo request
              </Button>
            </form>
          ) : (
            <section className={`${card} grid max-w-2xl gap-4 p-5`}>
              <h2 className="text-lg font-extrabold">Confirm your demo request</h2>
              <p className="break-words">
                Pickup: <strong>{reviewLocation}</strong>. No ambulance will be dispatched.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  kind="danger"
                  onClick={async () => {
                    if (await createEmergencyRequest(reviewLocation)) {
                      setReviewLocation(null);
                    }
                  }}
                >
                  Confirm demo request
                </Button>
                <Button kind="outline" onClick={() => setReviewLocation(null)}>
                  Cancel
                </Button>
              </div>
            </section>
          )}
          <section className="mt-5 grid max-w-2xl gap-3">
            {emergencyRequests.length ? (
              emergencyRequests.map((request) => (
                <RequestCard key={request.id} request={request} />
              ))
            ) : (
              <Empty>No saved emergency requests yet.</Empty>
            )}
          </section>
        </>
      ) : (
        <>
          {view === "dashboard" && (
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              {[
                { label: "Total requests", count: emergencyRequests.length, icon: "file" },
                {
                  label: "Awaiting assignment",
                  count: emergencyRequests.filter((request) => request.stage === 0).length,
                  icon: "clock",
                },
                {
                  label: "In progress",
                  count: emergencyRequests.filter(
                    (request) => request.stage > 0 && request.stage < 3,
                  ).length,
                  icon: "ambulance",
                },
              ].map((item) => (
                <section className={`${card} p-5`} key={item.label}>
                  <Tile icon={item.icon} />
                  <p className="mt-3 font-bold text-muted">{item.label}</p>
                  <p className="text-3xl font-extrabold">{item.count}</p>
                </section>
              ))}
            </div>
          )}
          {emergencyRequests.length ? (
            <div className="grid max-w-3xl gap-3">
              {emergencyRequests.map((request) => (
                <RequestCard
                  canAdvance={view === "requests"}
                  key={request.id}
                  onAdvance={(item) => advanceEmergencyRequest(item.id, item.stage)}
                  request={request}
                />
              ))}
            </div>
          ) : (
            <Empty>No emergency requests yet.</Empty>
          )}
        </>
      )}
    </>
  );
}
