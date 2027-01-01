import { ThinkingLevel } from "@google/genai";
import { createGeminiClient } from "./gemini";
import { prompts } from "./prompts";
import { documentSchema, parseDocument } from "./document-result";

// Default to the working Flash model already used by the site's chat.
// Deployments can select another document model without changing credentials.
const MODEL = process.env.GEMINI_DOCUMENT_MODEL || "gemini-3.5-flash-lite";

const PROMPT_FOR = {
  report: prompts.analyzeReport,
  prescription: prompts.explainPrescription,
  both: [prompts.analyzeReport, prompts.explainPrescription].join("\n"),
};

const languages = { en: "English", ne: "Nepali in Devanagari", roman: "Romanized Nepali in Latin script" };

// One error shape for the route to map: status plus a message safe to show.
export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;

  return error;
}

export async function explainDocument({ kind, documents, language, context, signal }) {
  const prompt = PROMPT_FOR[kind];

  if (!prompt) throw httpError(400, "Unsupported document type.");

  let client;

  try {
    client = createGeminiClient("GEMINI_API_KEY_2");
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
            { text: JSON.stringify({ patientDetails: context }) },
            ...documents.map(({ bytes, mimeType }) => ({
              inlineData: {
                mimeType,
                data: Buffer.from(bytes).toString("base64"),
              },
            })),
          ],
        },
      ],
      config: {
        systemInstruction: [
          prompts.document, prompt,
          "Use " + languages[language] + " for all explanations. Preserve exact quotes, units and JSON enums.",
          "If unreadable, use empty arrays and strings for unavailable fields.",
        ].join("\n"),
        responseMimeType: "application/json", responseSchema: documentSchema(kind),
        maxOutputTokens: 12288,
        thinkingConfig: MODEL.startsWith("gemini-2.5-") ? { thinkingBudget: 0 } : { thinkingLevel: ThinkingLevel.LOW },
        httpOptions: { timeout: 55000, retryOptions: { attempts: 1 } },
        abortSignal: signal,
      },
    });
  } catch (error) {
    if (error.status === 429) throw httpError(429, "Gemini's quota is temporarily exhausted. Wait before trying again, or use a fictional sample.");
    if ([400, 401, 403, 404].includes(error.status)) throw httpError(503, "The AI service is unavailable for this request. Contact the project team or use a fictional sample.");
    if (error.name === "AbortError" || error.name === "TimeoutError" || error.status === 504) throw httpError(504, "The explanation timed out or was cancelled. Try again with a smaller document.");
    if ([500, 503].includes(error.status)) throw httpError(503, "Gemini is temporarily busy. Try again shortly or use a fictional sample.");
    throw httpError(502, "The explanation could not be generated. Please try again.");
  }

  const text = response.text;

  if (!text) throw httpError(502, "The explanation came back empty. Please try again.");

  try {
    return parseDocument(text, kind, language, context);
  } catch {
    throw httpError(502, "We could not verify the explanation. Try a clearer copy or check with your pharmacist or doctor.");
  }
}
