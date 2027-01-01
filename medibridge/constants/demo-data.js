// Fictional demo data for the MediBridge prototype. No real patient, doctor or
// health information is stored anywhere in this file.

export const DEMO_DOCTORS = [
  {
    id: 0,
    name: "Dr. Aditi Shrestha",
    initials: "AS",
    spec: "General Physician",
    place: "Patan Care Clinic, Lalitpur",
    keywords: "fever cough fatigue headache general",
    years: 9,
    tone: "bg-[#d9f4ee]",
  },
  {
    id: 1,
    name: "Dr. Nabin Gurung",
    initials: "NG",
    spec: "Cardiologist",
    place: "Himal Heart Centre, Kathmandu",
    keywords: "palpitations heart blood pressure",
    years: 12,
    tone: "bg-[#e6efff]",
  },
  {
    id: 2,
    name: "Dr. Sneha Karki",
    initials: "SK",
    spec: "Dermatologist",
    place: "Seti Skin Clinic, Pokhara",
    keywords: "skin rash acne itch",
    years: 7,
    tone: "bg-[#efe9f5]",
  },
];

export const DEMO_APPOINTMENTS = [
  { id: 1, doctor: 0, day: 2, time: "10:30 AM", status: "Confirmed", patient: "Anisha Rai" },
  { id: 2, doctor: 0, day: 4, time: "2:00 PM", status: "Pending", patient: "Suman Tamang" },
];

export const DEMO_CHECKS = [
  { day: -6, pain: 7, temp: 37.8, notes: "" },
  { day: -4, pain: 5, temp: 37.3, notes: "" },
  { day: -2, pain: 4, temp: 37, notes: "" },
  { day: 0, pain: 3, temp: 36.8, notes: "Feeling a little better today." },
];

export const DEMO_TIMES = ["9:00 AM", "10:30 AM", "2:00 PM", "3:30 PM"];

export const DEMO_WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const DEMO_PATIENT = "Anisha Rai";
export const DEMO_PATIENT_CITY = "Lalitpur";
export const DEMO_DOCTOR_NAME = DEMO_DOCTORS[0].name;
export const DEMO_OTHER_PATIENTS = ["Suman Tamang", "Bikash Lama"];

export const DEMO_ACTIONS = [
  {
    title: "Explain a report",
    desc: "Get a simpler, AI-assisted explanation of your medical report.",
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
