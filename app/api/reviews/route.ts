import { NextResponse, type NextRequest } from 'next/server';
import { getSession } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase';
import { createReviewSchema, normalizeReviewMonth } from '@/lib/schemas';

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
        { error: 'Forbidden: you can only view your own reviews.' },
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
    const { data, error } = await supabase
      .from('reviews')
      .select(
        'id, employee_id, reviewer_id, review_month, output_quality, attendance, teamwork, comment, created_at'
      )
      .eq('employee_id', targetEmployeeId)
      .order('review_month', { ascending: false });

    if (error) {
      console.error('GET /api/reviews error:', error);
      return NextResponse.json({ error: 'Failed to load reviews.' }, { status: 500 });
    }

    return NextResponse.json({ reviews: data ?? [] }, { status: 200 });
  } catch (err) {
    console.error('GET /api/reviews exception:', err);
    return NextResponse.json({ error: 'Server configuration error.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (session.role !== 'manager') {
    return NextResponse.json(
      { error: 'Forbidden: only managers can submit reviews.' },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid review input.' },
      { status: 400 }
    );
  }

  const { employeeId, reviewMonth, outputQuality, attendance, teamwork, comment } =
    parsed.data;
  const normalizedMonth = normalizeReviewMonth(reviewMonth);

  try {
    const supabase = getSupabaseAdmin();

    // Verify employee exists
    const { data: employee, error: userError } = await supabase
      .from('users')
      .select('id, role')
      .eq('id', employeeId)
      .eq('role', 'employee')
      .maybeSingle();

    if (userError) {
      console.error('POST /api/reviews user lookup error:', userError);
      return NextResponse.json({ error: 'Failed to verify employee.' }, { status: 500 });
    }
    if (!employee) {
      return NextResponse.json({ error: 'Employee not found.' }, { status: 404 });
    }

    // Pre-check for duplicate (employee_id, review_month)
    const { data: existing, error: existingError } = await supabase
      .from('reviews')
      .select('id')
      .eq('employee_id', employeeId)
      .eq('review_month', normalizedMonth)
      .maybeSingle();

    if (existingError) {
      console.error('POST /api/reviews duplicate check error:', existingError);
      return NextResponse.json(
        { error: 'Failed to check existing reviews.' },
        { status: 500 }
      );
    }

    if (existing) {
      return NextResponse.json(
        { error: `A review for this employee in ${reviewMonth} already exists.` },
        { status: 409 }
      );
    }

    const { data: inserted, error: insertError } = await supabase
      .from('reviews')
      .insert({
        employee_id: employeeId,
        reviewer_id: session.userId,
        review_month: normalizedMonth,
        output_quality: outputQuality,
        attendance,
        teamwork,
        comment,
      })
      .select(
        'id, employee_id, reviewer_id, review_month, output_quality, attendance, teamwork, comment, created_at'
      )
      .single();

    if (insertError) {
      // Postgres 23505 unique_violation race-condition fallback
      if (insertError.code === '23505') {
        return NextResponse.json(
          { error: `A review for this employee in ${reviewMonth} already exists.` },
          { status: 409 }
        );
      }
      console.error('POST /api/reviews insert error:', insertError);
      return NextResponse.json({ error: 'Failed to save review.' }, { status: 500 });
    }

    return NextResponse.json({ review: inserted }, { status: 201 });
  } catch (err) {
    console.error('POST /api/reviews exception:', err);
    return NextResponse.json({ error: 'Server configuration error.' }, { status: 500 });
  }
}
