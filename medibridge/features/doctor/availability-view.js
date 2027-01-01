"use client";

import Icon from "../../components/ui/icon";
import { Button, Heading, Tile, card } from "../../components/ui/primitives";
import { useDemo } from "../../components/providers/demo-store";
import { DEMO_WEEKDAYS } from "../../constants/demo-data";
import { bookableDays } from "../../features/doctors/booking-days";

export default function AvailabilityView() {
  const { available, setAvailable, schedule, setSchedule, doctorName, setNotice, weekdayOf, dayLabel } =
    useDemo();
  const days = bookableDays(0, available, schedule, weekdayOf);

  return (
    <>
      <Heading title="Schedule">
        Set the days you accept appointments. Patients can book these demo slots.
      </Heading>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} grid content-start gap-4 p-5`}>
          <h2 className="text-lg font-extrabold">Working days</h2>
          <label className="flex min-h-12 items-center gap-3 font-bold">
            <input
              checked={available}
              onChange={(event) => setAvailable(event.target.checked)}
              type="checkbox"
            />
            Accepting new appointments
          </label>
          <fieldset>
            <legend className="mb-1 font-bold">Typical availability</legend>
            <div className="flex flex-wrap gap-x-3">
              {DEMO_WEEKDAYS.map((day) => (
                <label className="flex min-h-11 items-center gap-2" key={day}>
                  <input
                    checked={schedule.includes(day)}
                    onChange={(event) =>
                      setSchedule((items) =>
                        event.target.checked
                          ? [...items, day]
                          : items.filter((value) => value !== day),
                      )
                    }
                    type="checkbox"
                  />
                  {day}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <Button onClick={() => setNotice(`Schedule saved: ${schedule.join(", ") || "no days"}`)}>
              Save schedule
            </Button>
          </div>
        </section>
        <section className={`${card} p-5`}>
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Tile icon="clock" /> Next 14 days
          </h2>
          <p className="mt-2 font-semibold text-muted">
            {doctorName} · Nepal Time
          </p>
          {days.length ? (
            <ul className="mt-3 grid gap-2">
              {days.map((day) => (
                <li
                  className="flex min-h-11 items-center gap-3 rounded-xl bg-paper px-3 font-bold"
                  key={day}
                >
                  <Icon name="calendar" size={17} />
                  {dayLabel(day, { weekday: "long", month: "short", day: "numeric" })}
                  <span className="ml-auto text-muted">Open</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-line p-4 text-muted">
              <Icon name="alert" size={17} />
              No bookable days. Turn on “Accepting new appointments” or pick a working day.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
