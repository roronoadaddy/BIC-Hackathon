import { authenticatedFetch } from "./supabase/client";
import { minimumUrgency, higherUrgency } from "./ai/recovery-safety";

export const visitFields = [
  ["mainProblem", "Main problem", 1000],
  ["symptoms", "Symptoms", 1000],
  ["onset", "When did they start?", 120],
  ["severity", "Severity (1–10)"],
  ["feelingNow", "How you feel now", 1000],
  ["temperature", "Temperature (°C, optional)"],
  ["medicines", "Current medicines", 500],
  ["allergies", "Allergies", 500],
];

export const urgencyLabels = {
  today: "Today", soon: "Soon", monitor: "Monitor", unspecified: "Not assessed",
};

export function nepalDay(instant) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu" }).format(new Date(instant));
}

export function visitTime(instant) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kathmandu", weekday: "short", day: "numeric", month: "short",
    year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
  }).format(new Date(instant));
}

export function visitUrgency(base, answers) {
  const minimum = minimumUrgency({
    temperature: answers.temperature === "" ? null : Number(answers.temperature),
    pain: Number(answers.severity),
  }, visitFields.filter(([, , limit]) => limit).map(([key]) => answers[key]));
  if (base === "unspecified" && minimum === "monitor") return base;
  return higherUrgency(base, minimum);
}

export function validAnswers(answers) {
  return answers && visitFields.every(([key, , limit]) => {
    const value = answers[key];
    if (key === "severity") return Number.isInteger(value) && value >= 1 && value <= 10;
    if (key === "temperature") {
      if (value === null) return true;
      // Compare in tenths: 37.8 * 10 is 378.00000000000006, so an exact
      // Number.isInteger(value * 10) test rejects most real temperatures.
      const tenths = Math.round(value * 10);
      return Number.isFinite(value) && value >= 30 && value <= 45 &&
        Math.abs(value - tenths / 10) < 1e-9;
    }
    return typeof value === "string" && value.trim() && value.length <= limit;
  });
}

// The consent preview and the POST use the same allowlist. No history,
// account identifiers, or unreviewed hidden inputs are included.
export function visitSubmission(context, values) {
  const answers = {};
  for (const [key, , limit] of visitFields) {
    answers[key] = limit ? values[key].trim()
      : values[key] === "" || values[key] == null ? null : Number(values[key]);
  }
  return {
    patientName: context.patientName, checkIn: context.checkIn, aiSummary: context.aiSummary,
    urgency: visitUrgency(context.urgency, answers), ...answers,
  };
}

export function visitDefaults(context) {
  const { checkIn, duration, currentMedicines } = context;
  return {
    mainProblem: checkIn?.notes?.slice(0, 1000) ?? "",
    symptoms: checkIn?.notes?.slice(0, 1000) ?? "",
    onset: duration, severity: checkIn?.pain || "", feelingNow: checkIn?.notes?.slice(0, 1000) ?? "",
    temperature: checkIn?.temperature ?? "", medicines: currentMedicines, allergies: "",
  };
}

export async function visitRequest(endpoint, data, signal) {
  const response = await authenticatedFetch("/api/appointments" + endpoint, {
    method: "POST", headers: { "Content-Type": "application/json" },
    cache: "no-store", body: JSON.stringify(data), signal,
  });
  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(payload.error || "Please try again.");
    error.code = payload.code;
    throw error;
  }
  return payload;
}
