import { GoogleGenAI } from "@google/genai";
import { env, isGeminiConfigured } from "../config/env.js";

export type AiLanguage = "en" | "te" | "hi";

export interface AiAssistResult {
  mode: "gemini_live" | "rule_based_fallback";
  model?: string;
  reply: string;
}

export async function generateCareerAdvice(
  prompt: string,
  language: AiLanguage = "en"
): Promise<AiAssistResult> {
  if (!isGeminiConfigured() || !env.GEMINI_API_KEY) {
    return {
      mode: "rule_based_fallback",
      reply:
        "Rule-based Career Assistant: Complete your My Profile skills, run ATS Compatibility in Resume Center, and apply to matching opportunities."
    };
  }

  const langLabel = language === "te" ? "Telugu" : language === "hi" ? "Hindi" : "English";

  try {
    const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: modelName,
      contents: `You are YUVA BHARATH's Career Assistant. Respond concisely in ${langLabel}. Do not fabricate user credentials or statistics.\n\nUser question: ${prompt}`
    });

    const text = response.text?.trim();
    if (!text) {
      throw new Error("Empty Gemini response");
    }

    return {
      mode: "gemini_live",
      model: modelName,
      reply: text
    };
  } catch {
    return {
      mode: "rule_based_fallback",
      reply:
        "Rule-based Career Assistant (Gemini temporarily unavailable): Focus on your target role skills, projects, and ATS resume structure."
    };
  }
}
