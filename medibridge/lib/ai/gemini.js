import { GoogleGenAI } from "@google/genai";
import { requireEnvironmentVariable } from "../supabase/env";

export function createGeminiClient(environmentVariable = "GEMINI_API_KEY") {
  const apiKey = requireEnvironmentVariable(
    environmentVariable,
    process.env[environmentVariable],
  );

  return new GoogleGenAI({ apiKey });
}
