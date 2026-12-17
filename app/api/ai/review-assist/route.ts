import { NextResponse, type NextRequest } from 'next/server';
import { getSession } from '@/lib/session';
import { callGeminiJson } from '@/lib/gemini';
import {
  buildFallbackReviewAssist,
  buildReviewAssistPrompt,
} from '@/lib/prompts';
import {
  reviewAssistRequestSchema,
  reviewAssistResponseSchema,
} from '@/lib/schemas';

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (session.role !== 'manager') {
    return NextResponse.json(
      { error: 'Forbidden: only managers can use the comment assistant.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = reviewAssistRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid review assist request.' },
      { status: 400 }
    );
  }

  const prompt = buildReviewAssistPrompt(parsed.data);
  const geminiResult = await callGeminiJson(prompt, reviewAssistResponseSchema);

  if (geminiResult) {
    return NextResponse.json({ ...geminiResult, source: 'gemini' }, { status: 200 });
  }

  const fallback = buildFallbackReviewAssist(parsed.data);
  return NextResponse.json({ ...fallback, source: 'fallback' }, { status: 200 });
}
