import { GoogleGenAI } from "@google/genai";
import { requireEnvironmentVariable } from "../supabase/env";

export function createGeminiClient() {
  const apiKey = requireEnvironmentVariable(
    "GEMINI_API_KEY",
    process.env.GEMINI_API_KEY,
  );

  return new GoogleGenAI({ apiKey });
}
