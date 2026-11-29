import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT } from "./prompt";

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

export const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

export interface GenerateOptions {
  model?: string;
  contents: string;
  systemInstruction?: string;
}

export async function callGemini(options: GenerateOptions): Promise<string | null> {
  const client = getGeminiClient();
  if (!client) {
    return null;
  }

  try {
    const response = await client.models.generateContent({
      model: options.model || DEFAULT_MODEL,
      contents: options.contents,
      config: {
        systemInstruction: options.systemInstruction || SYSTEM_PROMPT,
      },
    });

    return response.text ?? null;
  } catch (err) {
    console.warn(`[callGemini] Error calling Gemini API: ${(err as Error).message}`);
    return null;
  }
}
