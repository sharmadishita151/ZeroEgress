import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY || '';

export const isGeminiConfigured = Boolean(apiKey && apiKey.trim().length > 0);

// Initialize official @google/genai client
export const ai = isGeminiConfigured
  ? new GoogleGenAI({ apiKey })
  : new GoogleGenAI({ apiKey: 'dummy-api-key-offline' });

export const GEMINI_MODEL = 'gemini-2.5-flash';
