// Interface constants. These are part of the design, not data: nothing here is
// stored in the database, and none of it is a person or an appointment.

// Index = day of week, 0 = Sunday, matching Postgres date_part('dow').
export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

// The four times a day this clinic offers, in Nepal time. The database enforces
// the same four (see public.validate_booking) — change both together.
export const SLOTS = [
  { label: "9:00 AM", hours: 9, minutes: 0 },
  { label: "10:30 AM", hours: 10, minutes: 30 },
  { label: "2:00 PM", hours: 14, minutes: 0 },
  { label: "3:30 PM", hours: 15, minutes: 30 },
];

export const STATUSES = ["Pending", "Confirmed", "Declined", "Cancelled"];

// Avatar tints for the doctor directory. Kept out of the database: they are
// presentation, picked in directory order.
export const AVATAR_TONES = ["bg-[#d9f4ee]", "bg-[#e6efff]", "bg-[#efe9f5]"];
export const DOCTOR_AVATAR_BUCKET = "doctor-avatars";

export const QUICK_ACTIONS = [
  {
    title: "Reports & prescriptions",
    desc: "Upload a report or prescription for a plain-language AI explanation.",
    icon: "spark",
    href: "/patient/reports",
    tone: "bg-[#d6faf2]",
  },
  {
    title: "Find a doctor",
    desc: "Discover specialists and book an appointment near you.",
    icon: "doctors",
    href: "/patient/find-doctors",
    tone: "bg-mist",
  },
  {
    title: "Recovery check-in",
    desc: "Log how you feel and see your recovery progress.",
    icon: "pulse",
    href: "/patient/recovery",
    tone: "bg-[#e8efff]",
  },
  {
    title: "Emergency help",
    desc: "Explore the demo ambulance request and tracker.",
    icon: "ambulance",
    href: "/patient/emergency",
    tone: "bg-[#ffe2ec]",
  },
];
