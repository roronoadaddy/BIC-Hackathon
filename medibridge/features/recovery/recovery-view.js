"use client";

import { useState } from "react";
import Icon from "../../components/ui/icon";
import { Button, Heading, card, field } from "../../components/ui/primitives";
import Chart from "../../components/charts/pain-trend";
import { usePortal } from "../../components/providers/portal-store";
import { fieldValue, formSubmit } from "../../lib/forms";

export default function RecoveryView() {
  const { checks, addCheckIn, deleteCheckIn, dayLabel, setError } = usePortal();
  const [pain, setPain] = useState(3);
  const flagged = checks.some((check) => check.pain >= 7 || check.temperature >= 38);

  return (
    <>
      <Heading title="Recovery check-in">
        Record how you feel and follow your progress. This demo does not send medical
        alerts.
      </Heading>
      <div className="grid gap-4 lg:grid-cols-2">
        <form
          className={`${card} grid gap-4 p-5`}
          onSubmit={formSubmit(async (data) => {
            const temperature = Number(fieldValue(data, "temp"));
            if (pain < 0 || pain > 10 || !(temperature >= 30 && temperature <= 45)) {
              setError("Choose a pain level from 0 to 10 and a temperature from 30 to 45 °C.");
              return;
            }
            await addCheckIn({ pain, temperature, notes: fieldValue(data, "notes") });
          })}
        >
          <h2 className="text-lg font-extrabold">Today’s check-in</h2>
          <label className="grid gap-2 font-bold">
            Pain level: {pain}/10
            <input
              className="h-11 w-full accent-[#1784a5]"
              max="10"
              min="0"
              onChange={(event) => setPain(Number(event.target.value))}
              type="range"
              value={pain}
            />
            <span className="flex justify-between font-medium text-muted">
              <span>No pain</span>
              <span>Severe pain</span>
            </span>
          </label>
          <label className="grid gap-2 font-bold">
            Temperature (°C)
            <input
              className={field}
              max="45"
              min="30"
              name="temp"
              placeholder="36.8"
              required
              step="0.1"
              type="number"
            />
          </label>
          <label className="grid gap-2 font-bold">
            Notes (optional)
            <textarea
              className={field}
              maxLength={300}
              name="notes"
              placeholder="How are you feeling today?"
              rows={3}
            />
          </label>
          <Button type="submit">Save check-in</Button>
        </form>
        <section className={`${card} p-5`}>
          <h2 className="text-lg font-extrabold">Pain level trend</h2>
          <Chart checks={checks} />
          {flagged && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#ffe2ec] p-3 font-semibold">
              <Icon name="alert" />
              <span>
                One or more check-ins reported pain of 7/10 or higher or a
                temperature of at least 38 °C. Contact your care team if you are worried.
              </span>
            </div>
          )}
          <ul className="mt-4 grid gap-3">
            {checks
              .slice(-3)
              .reverse()
              .map((check, index) => (
                <li className="border-t border-line pt-3" key={check.id ?? index}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <strong>
                      {dayLabel(check.day)} · {check.pain}/10 pain · {check.temperature} °C
                    </strong>
                    <Button
                      aria-label={`Delete check-in from ${dayLabel(check.day)}`}
                      className="min-h-9 px-3 py-1"
                      kind="outline"
                      onClick={() => deleteCheckIn(check.id)}
                    >
                      Delete
                    </Button>
                  </div>
                  {check.notes && (
                    <p className="mt-1 break-words text-muted">{check.notes}</p>
                  )}
                </li>
              ))}
          </ul>
        </section>
      </div>
    </>
  );
}
