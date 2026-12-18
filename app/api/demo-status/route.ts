import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

const DEMO_EMPLOYEE_IDS = ['emp-01', 'emp-02', 'emp-20'] as const;

export type DemoBadgeTone = 'neutral' | 'sky' | 'emerald' | 'amber';

export interface DemoStatusInfo {
  tag: string;
  tone: DemoBadgeTone;
}

function computeStatus(
  rows: Array<{
    review_month: string;
    output_quality: number;
    attendance: number;
    teamwork: number;
  }>
): DemoStatusInfo {
  if (rows.length === 0) {
    return { tag: 'Empty State', tone: 'neutral' };
  }
  if (rows.length === 1) {
    return { tag: '1 Check-in', tone: 'sky' };
  }

  const sorted = [...rows].sort((a, b) =>
    a.review_month.localeCompare(b.review_month)
  );
  const avg = (r: (typeof sorted)[number]) =>
    (r.output_quality + r.attendance + r.teamwork) / 3;

  const delta = avg(sorted[sorted.length - 1]) - avg(sorted[0]);
  if (delta >= 0.4) {
    return { tag: 'Improving', tone: 'emerald' };
  }
  if (delta <= -0.4) {
    return { tag: 'Declining', tone: 'amber' };
  }
  return { tag: 'Steady', tone: 'sky' };
}

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('reviews')
      .select('employee_id, review_month, output_quality, attendance, teamwork')
      .in('employee_id', [...DEMO_EMPLOYEE_IDS]);

    if (error) {
      return NextResponse.json({ statuses: {} }, { status: 200 });
    }

    const byEmp = new Map<string, typeof data>();
    for (const row of data ?? []) {
      const list = byEmp.get(row.employee_id) ?? [];
      list.push(row);
      byEmp.set(row.employee_id, list);
    }

    const statuses: Record<string, DemoStatusInfo> = {};
    for (const id of DEMO_EMPLOYEE_IDS) {
      statuses[id] = computeStatus(byEmp.get(id) ?? []);
    }

    return NextResponse.json(
      { statuses },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  } catch {
    return NextResponse.json({ statuses: {} }, { status: 200 });
  }
}
