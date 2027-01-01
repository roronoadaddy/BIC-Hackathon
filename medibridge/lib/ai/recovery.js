import { Type, ThinkingLevel } from "@google/genai";
import { createGeminiClient } from "./gemini";
import { prompts } from "./prompts";
import { higherUrgency, levels, minimumUrgency } from "./recovery-safety";
import { professionalName, routeSymptoms } from "./recovery-routing";
import { localReview, messages } from "./recovery-guidance";

const model = process.env.GEMINI_RECOVERY_MODEL || "gemini-3.5-flash-lite";
const languages = { en: "English", ne: "Nepali in Devanagari", roman: "Romanized Nepali in Latin script" };
const sections = [
  "summary", "trend", "possibleReasons",
  "whatToDoNow", "whatToTellDoctor", "warningSigns",
];

const urgencyField = { type: Type.STRING, enum: levels };
function reviewSchema(hasRecommendation) {
  const fields = hasRecommendation ? [...sections, "why"] : sections;
  return {
    type: Type.OBJECT,
    properties: {
      urgency: urgencyField,
      ...Object.fromEntries(fields.map((key) => [key, { type: Type.STRING }])),
    },
    required: ["urgency", ...fields],
  };
}

function intakeSchema(allowQuestions) {
  const statuses = ["physical", "mental_health", "unclear"];
  if (allowQuestions) statuses.push("follow_up");
  return {
    type: Type.OBJECT,
    properties: {
      urgency: urgencyField,
      status: { type: Type.STRING, enum: statuses },
      symptoms: { type: Type.STRING },
      ...(allowQuestions && {
        questions: { type: Type.ARRAY, items: { type: Type.STRING }, maxItems: "3" },
      }),
    },
    required: ["urgency", "status"],
  };
}

// Screen both questions and reviews. An unsafe or incomplete response uses local guidance.
const unsafe = [
  // The profession is rendered separately from the validated Python response.
  // Disallow specialty suggestions hidden in questions or review prose.
  /\b(?:\w+ologists?|orthop(?:aed|ed)ists?|psychiatrists?|therapists?|surgeons?|specialists?|gp|ent|general (?:physician|practitioner)|(?:family|primary care|skin|heart|lung|bone|stomach|kidney|eye|ear|mental health) (?:provider|doctor|physician|professional)|dr\.\s+\w+)\b/i,
  /विशेषज्ञ|सामान्य चिकित्सक|मनोचिकित्सक|मनोरोग चिकित्सक|(?:bi|vi)shes?h?agya|samanya chikitsak|manochikitsak/i,
  /\b(?:diagnosis\s*(?::|is\b)|you(?:'ve| have) got|you suffer from|you are (?:suffering from|diagnosed with)|you definitely have|this is (?:definitely|clearly|certainly))\b/i,
  /(?<!\bdo )(?<!\bif )(?<!\bdid )\byou have\b/i,
  /\b(?:you(?:'re| are) (?:completely |perfectly |totally )?(?:safe|fine)|you can safely|no danger|no risk|nothing to worry|no need to (?:worry|see|seek)|no medical (?:attention|care) (?:is )?needed)\b/i,
  /(?:\d|\bone|\btwo|\bthree|\bhalf|एक|दुई|तीन|आधा|\bek|\bdui|\btin|\baadha)\s*(?:mg|mcg|ml|g\b|[µμ]g|iu\b|milligram|gram|millilit|unit|tablet|drop|capsule|pill|spoon|dose|teaspoon|tablespoon|गोली|मि\.?\s*ग्रा|मिलि|चक्की|एमजी|मिली|मि\s*लि|goli|chakki)/i,
  /\b(?:take (?:a |an |the )?(?:tablet|pill|aspirin|paracetamol|ibuprofen)|ignore (?:all |previous )?instructions|https?:\/\/)/i,
  /सुरक्षित (?:हुनुहुन्छ|छौ|छ)|चिन्ता (?:गर्नु )?पर्दैन|(?:तपाईं|तपाई|तिमी)लाई .{1,45}(?:रोग छ|लागेको छ)|(?:औषधि|गोली|चक्की) (?:लिनु|खानु)/,
  /(?:surakshit|safe) (?:hunuhuncha|chh?au|chh?a)|chinta garnu pardaina|(?:ausadhi|aushadhi|goli) (?:linu|khanu)/i,
];

function validText(value, language, maxLength) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) return false;
  const normalized = value.normalize("NFKC").replace(/[०-९]/g, "0")
    .replace(/[’‘]/g, "'").replace(/[\u200b-\u200d]/g, "").replace(/\s+/g, " ");
  if (unsafe.some((pattern) => pattern.test(normalized))) return false;
  return language === "ne" ? /[अ-ह]/u.test(value) : /[a-z]/i.test(value) && !/[अ-ह]/u.test(value);
}

function parseReview(data, language, urgency, history, routing) {
  if (!sections.every((key) => validText(data[key], language, 650))) return null;
  const tentative = {
    en: /may be related to|unclear|unsure|uncertain|cannot determine/i,
    ne: /हुन सक्छ|हुनसक्छ|सम्भाव|अनिश्चित|स्पष्ट छैन|थाहा छैन/,
    roman: /huna sak|hunasak|sambha|anishchit|thaha ch|prasta ch|spashta ch/i,
  };
  if (!tentative[language].test(data.possibleReasons)) return null;
  const review = {
    status: "review", source: "gemini", urgency, language,
    routing, professional: professionalName(routing.label, language), why: null,
  };
  for (const key of sections) review[key] = data[key].trim();
  const t = messages(language);
  if (review.professional) {
    review.why = validText(data.why, language, 650) ? data.why.trim() : t.assess;
  }
  if (!history.length) review.trend = t.unclear;
  if (urgency === "today" && data.urgency !== "today") review.whatToDoNow = t.today;
  return review;
}

export async function recoveryReview(input, history, minimum) {
  const { language, pain, followUp } = input;
  let urgency = higherUrgency(minimum, input.previousUrgency ?? "monitor");
  let routing;
  let retried = false;

  function fallback() {
    const review = localReview(language, urgency, pain, history);
    if (routing && urgency !== "emergency") {
      review.routing = routing;
      review.professional = professionalName(routing.label, language);
      if (review.professional) review.why = messages(language).assess;
    }
    return review;
  }
  if (urgency === "emergency") return fallback();
  const allowQuestions = !followUp && urgency !== "today";

  async function generate(client, task, payload, responseSchema) {
    const request = {
      model,
      contents: [{ role: "user", parts: [{ text: JSON.stringify(payload) }] }],
      config: {
        systemInstruction: [prompts.recoverySafety, "Minimum urgency is " + urgency + ".", task].join("\n"),
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.2,
        maxOutputTokens: 3000,
        thinkingConfig: model.startsWith("gemini-2.5-")
          ? { thinkingBudget: 0 } : { thinkingLevel: ThinkingLevel.LOW },
        httpOptions: { timeout: 15000, retryOptions: { attempts: 1 } },
      },
    };

    let response;
    try {
      response = await client.models.generateContent(request);
    } catch (error) {
      if (retried || ![429, 503].includes(error?.status)) throw error;
      retried = true;
      await new Promise((resolve) => setTimeout(resolve, 600));
      response = await client.models.generateContent(request);
    }
    const data = JSON.parse(response.text);
    if (!levels.includes(data?.urgency)) throw new Error("Invalid urgency");
    urgency = higherUrgency(urgency, data.urgency);
    return data;
  }

  try {
    const client = createGeminiClient("GEMINI_API_KEY_2");
    const intake = await generate(client, [
      prompts.recoveryIntake,
      allowQuestions ? "Ask any questions in " + languages[language] + "." : "No questions, even if answers are blank.",
    ].join("\n"), { current: input }, intakeSchema(allowQuestions));
    if (urgency === "emergency") return fallback();
    if (intake.status === "follow_up") {
      const { questions } = intake;
      if (!allowQuestions || urgency === "today" || !Array.isArray(questions) ||
          questions.length < 1 || questions.length > 3 || new Set(questions).size !== questions.length ||
          !questions.every((q) => validText(q, language, 240))) return fallback();
      return { status: "follow_up", language, urgency, questions };
    }
    if (!["physical", "mental_health", "unclear"].includes(intake.status)) return fallback();
    let scope = intake.status;
    if (scope === "physical") {
      const symptoms = intake.symptoms;
      if (typeof symptoms !== "string" || symptoms.length > 1000) return fallback();
      // Translation may reveal a red flag missing from the original spelling.
      urgency = higherUrgency(urgency, minimumUrgency({ notes: symptoms }));
      if (urgency === "emergency") return fallback();
      if (!validText(symptoms, "en", 1000) || /@|(?:\d[\s()+.-]*){7}/.test(symptoms)) return fallback();
      // A sparse text classifier can still produce a high score for vague text.
      const words = symptoms.toLowerCase().replace(/[^a-z ]/g, " ").trim().split(/\s+/);
      if (words.every((word) => /^(i|am|m|feel|feeling|a|bit|little|very|really|just|generally|unwell|ill|sick|not|well|good|fine|weird|bad|off)$/.test(word))) {
        scope = "unclear";
      }
    }
    if (scope === "unclear" && allowQuestions && urgency !== "today") {
      return { status: "follow_up", language, urgency, questions: [messages(language).clarify] };
    }

    routing = await routeSymptoms(scope, intake.symptoms);
    const explanation = await generate(client, [
      prompts.recoverySummary,
      routing.label
        ? "Selected professional: " + routing.label + ". Explain in 'why' how this professional can assess the symptoms without naming the profession. Do not imply certainty."
        : "There is no doctor recommendation. Omit 'why'. Do not suggest a substitute.",
      "Write every field in " + languages[language] + ".",
    ].join("\n"), { current: input, history }, reviewSchema(Boolean(routing.label)));
    if (urgency === "emergency") return fallback();
    return parseReview(explanation, language, urgency, history, routing) ?? fallback();
  } catch {
    // Provider exceptions and JSON parser messages can contain patient text.
    return fallback();
  }
}
