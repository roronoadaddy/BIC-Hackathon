import { createGeminiClient } from "../../../../lib/ai/gemini";
import {
  DR_SETU_KNOWLEDGE,
  CLINICAL_GUIDANCE,
  ROUTE_ACTIONS,
  detectRouteAction,
} from "../../../../lib/ai/dr-setu-knowledge";

const GEMINI_MODEL = process.env.GEMINI_CHAT_MODEL || "gemini-3.5-flash-lite";

const INTENTS = {
  report: {
    words: ["report", "lab", "blood", "test", "result", "prescription", "medicine", "upload", "explain", "receipt", "bill", "invoice"],
    response:
      "Upload a report or prescription from the patient workspace. MediBridge reads the file and gives a plain-language explanation with questions for your doctor. AI can make mistakes, so confirm every result with your doctor.",
  },
  doctor: {
    words: ["doctor", "specialist", "symptom", "specialty", "find", "cardio", "neurolog", "dermat", "orthoped", "pediatric", "gynec", "ent"],
    response:
      "Describe your symptoms in the doctor search flow. MediBridge suggests a specialty, then shows doctors from the demo data. A suggestion is not a diagnosis; urgent symptoms should go to emergency care.",
  },
  booking: {
    words: ["book", "appointment", "slot", "schedule", "visit", "confirm", "cancel"],
    response:
      "Open Find a doctor, choose a doctor and select one of the fixed demo slots. The request is shown as pending until the doctor confirms or declines it.",
  },
  recovery: {
    words: ["recovery", "pain", "fever", "checkin", "check-in", "heal", "progress", "flag"],
    response:
      "Use Recovery check-in to record pain from 0–10, fever, and a short note. A demo flag is created for a high pain score or fever and appears for doctor follow-up. It is not a clinical monitoring system.",
  },
  emergency: {
    words: ["emergency", "ambulance", "102", "accident", "bleeding", "breathing", "unconscious", "urgent"],
    response:
      "If this is a real emergency, call 102 now. The MediBridge ambulance request is a demo only: it does not dispatch a vehicle and it is not monitored in real time.",
  },
  safety: {
    words: ["safe", "safety", "diagnos", "mistake", "privacy", "data", "real", "sample", "fictional"],
    response:
      "MediBridge does not diagnose or replace a clinician. Use fictional data only, confirm AI explanations with your doctor, and call 102 for a real emergency. The emergency and recovery flows are demo placeholders.",
  },
  demo: {
    words: ["demo", "try", "patient", "doctor workspace", "account", "login", "dashboard"],
    response:
      "The patient demo lets you try report explanation, doctor search, booking, recovery check-in and emergency flow. The doctor demo shows appointments, shared reports and follow-up flags.",
  },
  greeting: {
    words: ["namaste", "hello", "hi", "hey", "good morning", "good evening"],
    response:
      "Namaste. I am Dr.Setu, your MediBridge care guide. Ask me about reports, doctors, booking, recovery, emergency help or the demo.",
  },
};

const TYPO_MAP = {
  repot: "report",
  repots: "report",
  docotr: "doctor",
  docter: "doctor",
  apoinment: "appointment",
  appoinment: "appointment",
  emergeny: "emergency",
  emergncy: "emergency",
  recovry: "recovery",
  recovey: "recovery",
  prescripton: "prescription",
  sympton: "symptom",
};

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => TYPO_MAP[word] ?? word)
    .join(" ");
}

function localResponse(message, history = []) {
  const normalized = normalize(message);
  const recent = history
    .slice(-6)
    .map((item) => item.content)
    .join(" ");
  const context = normalize(recent);
  const emergencyRedFlags =
    normalized.includes("chest pain") ||
    normalized.includes("cannot breathe") ||
    normalized.includes("can't breathe") ||
    normalized.includes("unconscious") ||
    normalized.includes("severe bleeding") ||
    normalized.includes("stroke") ||
    normalized.includes("anaphylaxis");
  if (emergencyRedFlags) {
    return {
      answer: "This may be an emergency. Call 102 now in Nepal. If safe, have someone stay with you and move to a nearby emergency department.",
      action: ROUTE_ACTIONS.emergency,
    };
  }
  if (
    normalized.includes("headache") ||
    normalized.includes("fever") ||
    normalized.includes("cough") ||
    normalized.includes("rash") ||
    normalized.includes("vomit") ||
    normalized.includes("diarrhea") ||
    normalized.includes("dizzy")
  ) {
    return {
      answer: "Tell me the age group, how long it has lasted, severity, and any red flags such as breathing difficulty, confusion, fainting, severe weakness, dehydration, or severe pain. A doctor should review persistent or worsening symptoms.",
      action: ROUTE_ACTIONS.doctor,
    };
  }
  if (normalized.includes("receipt") || normalized.includes("bill") || normalized.includes("invoice")) {
    return {
      answer: "MediBridge has no separate receipt or bill upload page. If your receipt is a medical report or prescription, open Reports & prescriptions and upload a fictional PDF/JPG/PNG. For a general shopping bill or payment receipt, MediBridge cannot upload it.",
      action: ROUTE_ACTIONS.report,
    };
  }
  let best = { intent: "unknown", score: 0 };

  Object.entries(INTENTS).forEach(([intent, config]) => {
    const score = config.words.reduce((total, word) => {
      const exact = normalized.includes(word) ? 2 : 0;
      const contextBoost = context.includes(word) ? 0.35 : 0;
      return total + exact + contextBoost;
    }, 0);
    if (score > best.score) best = { intent, score };
  });

  if (normalized === "yes" || normalized === "ok" || normalized === "continue") {
    if (context.includes("report")) best = { intent: "report", score: 2 };
    if (context.includes("doctor")) best = { intent: "doctor", score: 2 };
    if (context.includes("book") || context.includes("appointment")) best = { intent: "booking", score: 2 };
  }

  if (best.score === 0) {
    return {
      answer: "I can guide you through reports/prescriptions, doctor search, booking, appointments, recovery, emergency demo, patient/doctor/admin portals or the public demo. Which one would you like to explore?",
      action: null,
    };
  }
  const actionKey = detectRouteAction(message);
  return {
    answer: INTENTS[best.intent].response,
    action: actionKey ? ROUTE_ACTIONS[actionKey] : null,
  };
}

export async function POST(request) {
  try {
    const { messages = [] } = await request.json();
    const userMessage = [...messages].reverse().find((item) => item.role === "user")?.content?.trim();
    if (!userMessage) return Response.json({ error: "Message is required." }, { status: 400 });

    let client;
    try {
      client = createGeminiClient("GEMINI_API_KEY_1");
    } catch {
      return Response.json({
        ...localResponse(userMessage, messages),
        mode: "offline",
        notice: "Live AI is not configured. Dr.Setu is using the local care guide.",
      });
    }

    let response;
    try {
      response = await client.models.generateContent({
        model: GEMINI_MODEL,
        contents: messages.slice(-12).map(({ role, content }) => ({
          role: role === "assistant" ? "model" : "user",
          parts: [{ text: content }],
        })),
        config: {
          temperature: 0.25,
          maxOutputTokens: 180,
          systemInstruction:
            `You are Dr.Setu, the friendly MediBridge care guide for Nepal. Use this exact website knowledge:
${DR_SETU_KNOWLEDGE}
${CLINICAL_GUIDANCE}
Use the clinical reasoning level for medical questions. Use the website knowledge for navigation. Answer in simple starter-friendly English. Never diagnose, prescribe or change treatment. For a real emergency say call 102 now. Tell users AI can make mistakes and to confirm with a doctor. If asked about a receipt/bill, say there is no separate receipt page; only medical reports/prescriptions are supported. If a requested page is protected, explain that sign-in may be required.`,
        },
      });
    } catch (error) {
      console.error("Google AI Studio request failed.", error);
      return Response.json({
        ...localResponse(userMessage, messages),
        mode: "offline",
        notice: "Live AI is temporarily unavailable. Dr.Setu switched to the local care guide.",
      });
    }

    const answer = response?.text?.trim();
    if (!answer) {
      return Response.json({
        ...localResponse(userMessage, messages),
        mode: "offline",
        notice: "Live AI returned no answer. Dr.Setu switched to the local care guide.",
      });
    }
    const actionKey = detectRouteAction(userMessage);
    return Response.json({
      answer,
      mode: "live",
      action: actionKey ? ROUTE_ACTIONS[actionKey] : null,
    });
  } catch (error) {
    console.error("Dr.Setu chat failed.", error);
    return Response.json({ error: "Dr.Setu could not answer right now. Please try again." }, { status: 500 });
  }
}
