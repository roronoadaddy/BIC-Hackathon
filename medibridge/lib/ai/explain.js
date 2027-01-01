import { Type } from "@google/genai";
import { createGeminiClient } from "./gemini";
import { prompts } from "./prompts";

// Current flash tier: it reads PDFs and images and is the fastest model that
// handles a multi-page report without a long wait.
// shortcut: pinned id — move to gemini-flash-latest when you want the alias and
// accept that behaviour can shift under you.
const MODEL = "gemini-3.8-flash";

const PROMPT_FOR = {
  report: prompts.analyzeReport,
  prescription: prompts.explainPrescription,
};

// The four sections the screens render, asked for as JSON so nothing has to
// parse prose.
const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    medicines: { type: Type.STRING },
    unusualValues: { type: Type.STRING },
    questions: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ["summary", "medicines", "unusualValues", "questions"],
};

// One error shape for the route to map: status plus a message safe to show.
export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;

  return error;
}

function parse(text) {
  let data;

  try {
    data = JSON.parse(text);
  } catch {
    throw httpError(502, "The explanation came back in a shape we could not read.");
  }

  return {
    summary: String(data.summary ?? ""),
    medicines: String(data.medicines ?? ""),
    unusualValues: String(data.unusualValues ?? ""),
    questions: Array.isArray(data.questions) ? data.questions.map(String) : [],
  };
}

// bytes are the uploaded file, still bytes: the route stays HTTP-shaped and the
// SDK gets the base64 it insists on.
export async function explainDocument({ kind, bytes, mimeType }) {
  const prompt = PROMPT_FOR[kind];

  if (!prompt) throw httpError(400, "Unsupported document type.");

  let client;

  try {
    client = createGeminiClient();
  } catch {
    throw httpError(503, "The explanation service is not configured.");
  }

  let response;

  try {
    response = await client.models.generateContent({
      model: MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: Buffer.from(bytes).toString("base64"),
              },
            },
          ],
        },
      ],
      config: { responseMimeType: "application/json", responseSchema: RESPONSE_SCHEMA },
    });
  } catch {
    // The SDK throws the same way for a bad key, a quota, a safety block and a
    // dropped connection, so the caller gets one generation message.
    throw httpError(502, "The explanation could not be generated. Please try again.");
  }

  const text = response.text;

  if (!text) throw httpError(502, "The explanation came back empty. Please try again.");

  return parse(text);
}
