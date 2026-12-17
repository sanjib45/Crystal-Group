import { GoogleGenerativeAI } from '@google/generative-ai';
import type { z } from 'zod';

const GEMINI_TIMEOUT_MS = 10_000;
const GEMINI_MODEL = 'gemini-3.5-flash-lite';

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

async function runWithTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Gemini request timed out')), ms);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function callGeminiJson<T>(
  prompt: string,
  schema: z.ZodType<T>
): Promise<T | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.3,
    },
  });

  // 10s timeout with 1 retry on transient failure
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const result = await runWithTimeout(
        model.generateContent(prompt),
        GEMINI_TIMEOUT_MS
      );
      const rawText = result.response.text();
      const cleaned = stripMarkdownFences(rawText);
      const parsedJson = JSON.parse(cleaned);
      const validated = schema.safeParse(parsedJson);
      if (validated.success) {
        return validated.data;
      }
      console.warn('Gemini JSON failed Zod validation:', validated.error.issues);
    } catch (err) {
      console.warn(`Gemini attempt ${attempt + 1} failed:`, err);
    }
  }

  return null;
}
