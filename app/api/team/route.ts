import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase';
import {
  getCurrentUtcMonth,
  toYearMonth,
  type TeamMemberSummary,
} from '@/lib/schemas';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (session.role !== 'manager') {
    return NextResponse.json(
      { error: 'Forbidden: only managers can view the team roster.' },
      { status: 403 }
    );
  }

  try {
    const supabase = getSupabaseAdmin();
    const currentMonth = getCurrentUtcMonth();

    const [{ data: users, error: usersError }, { data: reviews, error: reviewsError }] =
      await Promise.all([
        supabase
          .from('users')
          .select('id, name, username, department')
          .eq('role', 'employee')
          .order('name', { ascending: true }),
        supabase
          .from('reviews')
          .select('employee_id, review_month')
          .order('review_month', { ascending: false }),
      ]);

    if (usersError || reviewsError) {
      console.error('GET /api/team error:', usersError ?? reviewsError);
      return NextResponse.json({ error: 'Failed to load team data.' }, { status: 500 });
    }

    const monthsByEmployee = new Map<string, string[]>();
    for (const row of reviews ?? []) {
      const ym = toYearMonth(row.review_month);
      const list = monthsByEmployee.get(row.employee_id) ?? [];
      list.push(ym);
      monthsByEmployee.set(row.employee_id, list);
    }

    const employees: TeamMemberSummary[] = (users ?? []).map((u) => {
      const reviewedMonths = monthsByEmployee.get(u.id) ?? [];
      return {
        id: u.id,
        name: u.name,
        username: u.username,
        department: u.department,
        reviewedMonths,
        reviewedThisMonth: reviewedMonths.includes(currentMonth),
      };
    });

    return NextResponse.json({ currentMonth, employees }, { status: 200 });
  } catch (err) {
    console.error('GET /api/team exception:', err);
    return NextResponse.json({ error: 'Server configuration error.' }, { status: 500 });
  }
}
