"use client";

import { useState } from "react";
import Icon from "../../components/ui/icon";
import { Button, Heading, Input, Tile, card } from "../../components/ui/primitives";
import { usePortal } from "../../components/providers/portal-store";
import { fieldValue, formSubmit } from "../../lib/forms";

const steps = ["Request received", "Ambulance assigned", "Arrived at pickup"];

export default function EmergencyDemo({
  title = "Emergency assistance",
  description = "Practice the ambulance request flow without contacting a dispatcher.",
  note,
  startStage = -1,
  showForm = true,
}) {
  const { requireOnline } = usePortal();
  const [stage, setStage] = useState(startStage);
  const [location, setLocation] = useState(showForm ? "" : "Patan Dhoka, Lalitpur (sample)");

  return (
    <>
      <Heading title={title}>{description}</Heading>
      <div className="mb-4 flex items-center gap-3 rounded-xl bg-[#ffe2ec] p-4 font-extrabold">
        <Tile icon="ambulance" tone="bg-rose" />
        Demo only. In a real emergency call 102.
      </div>
      {note && <p className="mb-4 max-w-2xl text-muted">{note}</p>}

      {showForm && stage < 0 ? (
        <form
          className={`${card} grid max-w-2xl gap-4 p-5`}
          onSubmit={formSubmit((data) => {
            if (!requireOnline()) return;
            setLocation(fieldValue(data, "location"));
            setStage(0);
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
          <h2 className="text-lg font-extrabold">
            {stage === 0 ? "Confirm your demo request" : "Demo status tracker"}
          </h2>
          <p className="break-words">
            Pickup: <strong>{location || "sample location"}</strong>. No ambulance will be
            dispatched.
          </p>
          {stage > 0 && (
            <ol className="grid gap-2">
              {steps.map((step, index) => {
                const done = stage > index;
                return (
                  <li
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3 ${
                      done ? "bg-[#ffe2ec]" : "bg-paper"
                    }`}
                    key={step}
                  >
                    <Icon name={done ? "check" : "clock"} size={18} />
                    <span className="font-bold">{step}</span>
                    <span className="ml-auto text-muted">
                      {done ? "Complete" : "Waiting"}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          <div className="flex flex-wrap gap-2">
            {stage < 3 && (
              <Button
                kind="danger"
                onClick={() => {
                  if (requireOnline()) setStage(stage + 1);
                }}
              >
                {stage === 0 ? "Confirm demo request" : "Advance demo status"}
              </Button>
            )}
            <Button
              kind="outline"
              onClick={() => setStage(showForm ? -1 : startStage)}
            >
              {stage === 0
                ? "Cancel"
                : stage >= 3
                  ? "Start over"
                  : "End simulation"}
            </Button>
          </div>
        </section>
      )}
    </>
  );
}
