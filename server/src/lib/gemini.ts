import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
dotenv.config();

export const GEMINI_MODEL = 'gemini-2.5-flash';

let _aiInstance: GoogleGenAI | null = null;

/**
 * Returns a lazily initialized GoogleGenAI client if a valid GEMINI_API_KEY is present.
 * Prevents server startup crashes when GEMINI_API_KEY is unconfigured or dummy.
 */
export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (
    !apiKey ||
    apiKey === 'your-gemini-api-key-here' ||
    apiKey === 'dummy-api-key-offline' ||
    apiKey.length === 0
  ) {
    return null;
  }

  if (!_aiInstance) {
    try {
      _aiInstance = new GoogleGenAI({ apiKey });
    } catch {
      _aiInstance = null;
    }
  }

  return _aiInstance;
}

export function isGeminiConfigured(): boolean {
  return getGeminiClient() !== null;
}
