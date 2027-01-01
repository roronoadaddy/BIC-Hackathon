// Demo booking window: the next 14 days. Doctor 0 (the demo doctor this account
// "belongs" to) is only bookable on the weekdays the doctor marked as available.
export function bookableDays(doctorId, available, schedule, weekdayOf) {
  return Array.from({ length: 14 }, (_, index) => index + 1).filter(
    (day) => doctorId !== 0 || (available && schedule.includes(weekdayOf(day))),
  );
}
