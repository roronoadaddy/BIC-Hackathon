export function classNames(...values) {
  return values.filter(Boolean).join(" ");
}

// The demo data is dated relative to today. The calendar date is resolved once per
// request on the server (see RoleShell) and passed down, so the server and the
// browser always format the same day.
export function todayParts() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()];
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Formatted by hand rather than with Intl: ICU data differs between Node and the
// browser, which would desync the server-rendered HTML from hydration.
export function formatDay(today, offset = 0, options = { weekday: "short", month: "short", day: "numeric" }) {
  const [year, month, day] = today;
  const date = new Date(year, month - 1, day + offset);
  const parts = [];

  if (options.weekday === "long") parts.push(WEEKDAYS[date.getDay()]);
  else if (options.weekday === "short") parts.push(WEEKDAYS[date.getDay()].slice(0, 3));

  if (options.day === "numeric" || options.month === "short") {
    parts.push(`${date.getDate()} ${MONTHS[date.getMonth()]}`);
  }

  return parts.join(", ");
}

export function initialsOf(name) {
  return name
    .replace(/^Dr\. /, "")
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}
