import { Type } from "@google/genai";
import { CONTEXT_FIELDS, UNREADABLE } from "./document-upload";

const string = { type: Type.STRING };
const choose = (...values) => ({ ...string, enum: values });
const strings = (...keys) => Object.fromEntries(keys.map((key) => [key, string]));
const object = (properties) => ({ type: Type.OBJECT, properties, required: Object.keys(properties) });
const list = (items) => ({ type: Type.ARRAY, items });
const test = object({
  ...strings("test", "value", "range"),
  rangeSource: choose("printed", "typical", "unavailable"),
  status: choose("Normal", "Low", "High", "Unknown"),
  ...strings("measures", "links", "distance"),
});
const medicine = object(strings(
  "evidence", "brand", "generic", "statedReason", "commonUses", "dose", "directions", "duration",
  "howItHelps", "sideEffects", "warningSigns", "interactions",
));

export function documentSchema(kind) {
  return object({
    readable: { type: Type.BOOLEAN },
    urgentWarning: string,
    summary: list(string),
    ...(kind !== "prescription" && {
      results: list(test), ...strings("connections", "followUp", "lifestyle"),
    }),
    ...(kind !== "report" && {
      medicines: list(medicine),
      safety: object(strings("allergies", "duplicates", "interactions", "pregnancy", "breastfeeding", "age")),
    }),
    questions: list(string),
  });
}

// Every returned property is explicitly selected. Neither the private evidence
// text nor any unexpected model fields are sent to the browser.
function read(value, optional = false) {
  if (typeof value !== "string" || value.length > 1800 || (!optional && !value.trim())) {
    throw new Error("Incomplete field");
  }
  return value.trim();
}

// These are additional checks on generated prose, never a source of medical advice.
const blocked = [
  /https?:\/\/|\byou (?:definitely have|are safe|have been diagnosed with)\b/i,
  /(?:^|[.!?]\s+)(?:please |you (?:must|should|can|need to) )?(?:start|stop|increase|decrease|double|skip|switch|change|reduce)\b/i,
  /\b(?:take|give|use)\s+(?:a |one |two |three |half )?(?:dose|tablet|capsule|pill|\d)/i,
  /\b(?:\d+(?:\.\d+)?|one|two|three|half)\s*(?:tablets?|capsules?|pills?|mg|mcg|ml)\b(?!\s*\/)/i,
  /औषधि (?:बन्द|सुरु|परिवर्तन) गर्नु|au(?:sha|sa)dhi (?:banda|suru) garnu|(?:गोली|चक्की) (?:खानु|लिनु)/i,
];

function prose(value) {
  const text = read(value);
  const normalized = text.normalize("NFKC").replace(/[०-९]/g, "0").replace(/\s+/g, " ");
  if (blocked.some((rule) => rule.test(normalized))) {
    throw new Error("Unexpected medical instruction");
  }
  return text;
}

function lines(value, min, max, parse) {
  if (!Array.isArray(value) || value.length < min || value.length > max) throw new Error("Invalid list");
  return value.map(parse);
}

function result(row) {
  if (!test.properties.rangeSource.enum.includes(row.rangeSource) ||
      !test.properties.status.enum.includes(row.status)) throw new Error("Invalid result");
  const name = read(row.test);
  const value = read(row.value);
  const range = read(row.range, true);
  const missing = !range || range === UNREADABLE || row.rangeSource === "unavailable";
  const status = missing || [name, value].includes(UNREADABLE) ? "Unknown" : row.status;
  const abnormal = status === "Low" || status === "High";
  return {
    test: name, value, range: missing ? UNREADABLE : range,
    rangeSource: missing ? "unavailable" : row.rangeSource, status,
    ...(abnormal && { measures: prose(row.measures), links: prose(row.links), distance: prose(row.distance) }),
  };
}

const times = {
  morning: /\bmornings?\b|बिहान|बिहानी|\bbihana?\b/i,
  afternoon: /\bafternoons?\b|दिउँसो|दिउसो|\bdiu[nm]?so\b/i,
  evening: /\bevenings?\b|साँझ|सांझ|बेलुका|\bsaan?jh|\bbeluka\b/i,
  night: /\b(?:nights?|nightly|bedtime)\b|राति|राती|सुत्ने बेला|\br[a]+ti\b/i,
};

const partial = /[?…]|\.\.|_{2,}|\b(?:unknown|unreadable|illegible|unclear|unidentified|not clearly readable)\b/i;
const conditional = /\b(?:as needed|if|prn|when required|except|or|avoid|not|unless|alternate|every other|instead of)\b|आवश्यक|परेमा|वा |नखानु|पर्दा|parema/i;

function medicineRow(row) {
  const source = read(row.evidence, true).replace(/\s+/g, " ");
  function quote(key) {
    const part = read(row[key], true).replace(/\s+/g, " ");
    if (!part) return "";
    if (partial.test(part)) return UNREADABLE;
    // Reject substrings such as "5 mg" inside "15 mg" or "0.5 mg".
    const index = source.indexOf(part);
    if (index < 0 || /[\p{L}\p{N}\p{M}]/u.test(source[index - 1] ?? "") ||
        /[\p{L}\p{N}\p{M}]/u.test(source[index + part.length] ?? "") ||
        /^(?:[?…]|\.\.|_{2,})/.test(source.slice(index + part.length)) ||
        /\d[.,/]$/.test(source.slice(0, index)) || /^[.,/]\d/.test(source.slice(index + part.length))) {
      return UNREADABLE;
    }
    return part;
  }
  const brand = quote("brand");
  const generic = quote("generic");
  if ((!brand && !generic) || brand === UNREADABLE || generic === UNREADABLE) {
    return { brand: UNREADABLE, generic: "", unreadable: true, slots: [] };
  }
  const dose = quote("dose") || UNREADABLE;
  const directions = quote("directions") || UNREADABLE;
  const duration = quote("duration") || UNREADABLE;
  const statedReason = quote("statedReason");
  // Never convert "twice a day" to specific times or create another dose.
  const schedule = ![dose, directions].includes(UNREADABLE) && !conditional.test(source) && !partial.test(source);
  const slots = schedule ? Object.keys(times).filter((key) => times[key].test(directions)) : [];
  return {
    brand, generic, dose, directions, duration, statedReason, slots,
    commonUses: statedReason ? "" : prose(row.commonUses),
    howItHelps: prose(row.howItHelps), sideEffects: prose(row.sideEffects),
    warningSigns: prose(row.warningSigns), interactions: prose(row.interactions),
  };
}

export function parseDocument(text, kind, language, context) {
  const data = JSON.parse(text);
  if (data?.readable === false) return { readable: false, language };
  if (data?.readable !== true) throw new Error("Missing readability");
  const explanation = {
    readable: true, language,
    urgentWarning: data.urgentWarning === "" ? "" : prose(data.urgentWarning),
    summary: lines(data.summary, 2, 3, prose),
    questions: lines(data.questions, 3, 5, prose),
    missing: Object.keys(CONTEXT_FIELDS).filter((key) => !context[key]),
  };
  if (kind !== "prescription") {
    explanation.results = lines(data.results, 1, 150, result);
    for (const key of ["connections", "followUp", "lifestyle"]) explanation[key] = prose(data[key]);
  }
  if (kind !== "report") {
    explanation.medicines = lines(data.medicines, 1, 50, medicineRow);
    const keys = Object.keys(documentSchema(kind).properties.safety.properties);
    explanation.safety = Object.fromEntries(keys.map((key) => [key, prose(data.safety[key])]));
  }
  return explanation;
}
