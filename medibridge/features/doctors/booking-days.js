import { weekdayIndex } from "../../lib/utils";

// The booking window: the next 14 days, limited to the weekdays the doctor works.
// The database re-checks all of this (public.validate_booking), so this is only
// about not offering a slot that would be refused.
export function bookableDays(doctor, today) {
  if (!doctor || !doctor.accepting) return [];

  return Array.from({ length: 14 }, (_, index) => index + 1).filter((day) =>
    doctor.weekdays.includes(weekdayIndex(today, day)),
  );
}
