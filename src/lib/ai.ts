import { createGoogleGenerativeAI } from '@ai-sdk/google';

export function getGeminiModel() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return null;
  }
  const google = createGoogleGenerativeAI({ apiKey });
  return google('gemini-3.6-flash');
}
