import { createGoogleGenerativeAI } from '@ai-sdk/google';

const DEFAULT_GEMINI_MODEL = 'gemini-3.6-flash';

export function getGeminiModel() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return null;
  }
  const modelName = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const google = createGoogleGenerativeAI({ apiKey });
  return google(modelName);
}
