import { GoogleGenAI } from '@google/genai';

import { AppError } from '../middleware/error.middleware.js';

const DEFAULT_MODEL = 'gemini-2.5-flash';
let geminiClient;

export const GEMINI_MODEL = process.env.GEMINI_MODEL || DEFAULT_MODEL;

export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new AppError(
      'The AI service is not configured.',
      503,
      'AI_NOT_CONFIGURED'
    );
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey });
  }

  return geminiClient;
}
