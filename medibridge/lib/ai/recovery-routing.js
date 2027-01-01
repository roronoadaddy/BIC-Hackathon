import "server-only";

const gp = "General physician";
// Keep the accepted labels in sync with model/train.py. The classifier only
// sees English symptom descriptions, regardless of the patient's reply language.
const routes = new Map([
  [gp, ["सामान्य चिकित्सक", "Samanya chikitsak"]],
  ["Dermatologist", ["छाला रोग विशेषज्ञ", "Chhala rog bisheshagya"]],
  ["Pulmonologist", ["फोक्सो रोग विशेषज्ञ", "Phokso rog bisheshagya"]],
  ["Gastroenterologist", ["पाचन रोग विशेषज्ञ", "Pachan rog bisheshagya"]],
  ["Orthopedist", ["हाडजोर्नी विशेषज्ञ", "Hadjorni bisheshagya"]],
  ["Cardiologist", ["मुटु रोग विशेषज्ञ", "Mutu rog bisheshagya"]],
  ["Neurologist", ["स्नायु रोग विशेषज्ञ", "Snayu rog bisheshagya"]],
  ["Urologist", ["मूत्र रोग विशेषज्ञ", "Mutra rog bisheshagya"]],
]);

export function professionalName(label, language) {
  if (!routes.has(label)) return null;
  if (language === "en") return label;
  return routes.get(label)[language === "ne" ? 0 : 1];
}

export async function routeSymptoms(scope, symptoms) {
  // The intake can decline classification. Only /predict can supply a label.
  if (scope !== "physical") {
    return { status: scope === "mental_health" ? "mental_health" : "unclear", label: null };
  }

  const unavailable = { status: "unavailable", label: null };
  try {
    const url = new URL(process.env.SPECIALIST_MODEL_URL || "http://127.0.0.1:5000/predict");
    const key = process.env.SPECIALIST_MODEL_KEY?.trim();
    const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    if (!local && (url.protocol !== "https:" || !key)) return unavailable;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(key && { Authorization: "Bearer " + key }),
      },
      body: JSON.stringify({ symptoms }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return unavailable;
    const { suggested_specialist: label, model_score: score, uncertain } = await response.json();
    if (!routes.has(label) || typeof uncertain !== "boolean" || (uncertain && label !== gp) ||
        !Number.isFinite(score) || score < 0 || score > 1) return unavailable;

    // Python applies threshold.txt to the unrounded score. For an uncertain
    // result the top score belongs to the original prediction, possibly not GP.
    return { status: uncertain ? "uncertain" : "model", label, topModelScore: score };
  } catch {
    return unavailable;
  }
}
