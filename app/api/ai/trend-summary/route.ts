import { createHash } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { getSession } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase';
import { callGeminiJson } from '@/lib/gemini';
import {
  buildFallbackTrendSummary,
  buildTrendSummaryPrompt,
} from '@/lib/prompts';
import { trendSummaryResponseSchema } from '@/lib/schemas';

function computeReviewsHash(
  reviews: Array<{ id: string; created_at: string }>
): string {
  const canonical = [...reviews]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((r) => `${r.id}:${r.created_at}`)
    .join('|');
  return createHash('sha256').update(canonical).digest('hex');
}

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const requestedId = request.nextUrl.searchParams.get('employeeId')?.trim() || null;

  let targetEmployeeId: string;
  if (session.role === 'employee') {
    if (requestedId && requestedId !== session.userId) {
      return NextResponse.json(
        { error: 'Forbidden: you can only view your own AI insights.' },
        { status: 403 }
      );
    }
    targetEmployeeId = session.userId;
  } else {
    if (!requestedId) {
      return NextResponse.json(
        { error: 'employeeId query parameter is required.' },
        { status: 400 }
      );
    }
    targetEmployeeId = requestedId;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: reviews, error: reviewsError } = await supabase
      .from('reviews')
      .select(
        'id, review_month, output_quality, attendance, teamwork, comment, created_at'
      )
      .eq('employee_id', targetEmployeeId)
      .order('review_month', { ascending: false });

    if (reviewsError) {
      console.error('GET /api/ai/trend-summary reviews error:', reviewsError);
      return NextResponse.json({ error: 'Failed to load reviews.' }, { status: 500 });
    }

    if (!reviews || reviews.length === 0) {
      return NextResponse.json({ summary: null, source: 'empty' }, { status: 200 });
    }

    const reviewsHash = computeReviewsHash(reviews);

    // Check cache
    const { data: cached } = await supabase
      .from('ai_summaries')
      .select('reviews_hash, summary_json')
      .eq('employee_id', targetEmployeeId)
      .maybeSingle();

    if (cached && cached.reviews_hash === reviewsHash) {
      const parsedCache = trendSummaryResponseSchema.safeParse(cached.summary_json);
      if (parsedCache.success) {
        return NextResponse.json(
          { ...parsedCache.data, source: 'cache' },
          { status: 200 }
        );
      }
    }

    // Use last 6 months of scores & comments (no PII)
    const lastSix = reviews.slice(0, 6);
    const prompt = buildTrendSummaryPrompt(lastSix);
    const geminiResult = await callGeminiJson(prompt, trendSummaryResponseSchema);

    if (geminiResult) {
      // Cache valid Gemini output
      await supabase.from('ai_summaries').upsert(
        {
          employee_id: targetEmployeeId,
          reviews_hash: reviewsHash,
          summary_json: geminiResult,
          created_at: new Date().toISOString(),
        },
        { onConflict: 'employee_id' }
      );

      return NextResponse.json(
        { ...geminiResult, source: 'gemini' },
        { status: 200 }
      );
    }

    const fallback = buildFallbackTrendSummary(lastSix);
    return NextResponse.json(
      { ...fallback, source: 'fallback' },
      { status: 200 }
    );
  } catch (err) {
    console.error('GET /api/ai/trend-summary exception:', err);
    return NextResponse.json(
      { error: 'Failed to generate trend summary.' },
      { status: 500 }
    );
  }
}
