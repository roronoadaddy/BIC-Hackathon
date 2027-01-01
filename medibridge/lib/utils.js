export function classNames(...values) {
  return values.filter(Boolean).join(" ");
}

// Nepal is the only time zone this app serves, and it has no daylight saving:
// UTC+05:45. Shifting the instant and reading the UTC parts gives Nepal
// wall-clock values that are identical in Node and in the browser, where Intl
// would format them differently and desync the server HTML from hydration.
const NEPAL_OFFSET_MS = 345 * 60 * 1000;
const DAY_MS = 86400000;

export function nepalParts(value = new Date()) {
  const date = typeof value === "string" ? new Date(value) : value;
  const shifted = new Date(date.getTime() + NEPAL_OFFSET_MS);

  return [
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate(),
  ];
}

// A date-only value is already a calendar date, so read it as written instead of
// shifting it into Nepal time a second time.
export function dateParts(value) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value.split("-").map(Number);
  }

  return nepalParts(value);
}

export function todayParts() {
  return nepalParts();
}

function toUtcDay([year, month, day]) {
  return Date.UTC(year, month - 1, day);
}

export function dayOffset(today, value) {
  return Math.round((toUtcDay(dateParts(value)) - toUtcDay(today)) / DAY_MS);
}

// Minutes past midnight in Nepal, for matching an instant against a time slot.
export function nepalMinutes(value) {
  const shifted = new Date(new Date(value).getTime() + NEPAL_OFFSET_MS);

  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

// 0 = Sunday, the same numbering as Postgres date_part('dow').
export function nepalWeekday(value) {
  return new Date(new Date(value).getTime() + NEPAL_OFFSET_MS).getUTCDay();
}

// The weekday of a day N days from `today`, also 0 = Sunday.
export function weekdayIndex(today, offset) {
  const [year, month, day] = today;

  return new Date(Date.UTC(year, month - 1, day + offset)).getUTCDay();
}

// The instant a slot starts on a given day, in Nepal time, as ISO for the API.
export function startsAt(today, offset, slot) {
  const [year, month, day] = today;

  return new Date(
    Date.UTC(year, month - 1, day + offset, slot.hours, slot.minutes) - NEPAL_OFFSET_MS,
  ).toISOString();
}

const WEEKDAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Formatted by hand rather than with Intl, and anchored in UTC, so the server and
// the browser always produce the same string for the same day.
export function formatDay(today, offset = 0, options = { weekday: "short", month: "short", day: "numeric" }) {
  const [year, month, day] = today;
  const date = new Date(Date.UTC(year, month - 1, day + offset));
  const parts = [];

  if (options.weekday === "long") parts.push(WEEKDAY_LABELS[date.getUTCDay()]);
  else if (options.weekday === "short") parts.push(WEEKDAY_LABELS[date.getUTCDay()].slice(0, 3));

  if (options.day === "numeric" || options.month === "short") {
    parts.push(`${date.getUTCDate()} ${MONTH_LABELS[date.getUTCMonth()]}`);
  }

  return parts.join(", ");
}

export function initialsOf(name) {
  return String(name || "")
    .replace(/^Dr\. /, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}
