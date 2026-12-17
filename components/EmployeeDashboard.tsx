'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { toYearMonth, type ReviewRecord } from '@/lib/schemas';
import { AIInsightCard } from './AIInsightCard';
import { TrendChart } from './TrendChart';
import { Timeline } from './Timeline';

function formatMonthLabel(dateStr: string): string {
  const ym = toYearMonth(dateStr);
  const [y, m] = ym.split('-');
  const d = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
  return d.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function EmployeeDashboard() {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/reviews');
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Failed to load your performance reviews.');
        return;
      }
      setReviews(data.reviews ?? []);
    } catch {
      setError('Network error while loading your reviews.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/reviews')
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok) {
          setError(data.error ?? 'Failed to load your performance reviews.');
          return;
        }
        setReviews(data.reviews ?? []);
      })
      .catch(() => {
        if (!cancelled) setError('Network error while loading your reviews.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const kpis = useMemo(() => {
    if (reviews.length === 0) return null;
    const sorted = [...reviews].sort((a, b) =>
      b.review_month.localeCompare(a.review_month)
    );
    const latest = sorted[0];
    const latestAvg = (
      (latest.output_quality + latest.attendance + latest.teamwork) /
      3
    ).toFixed(1);

    const avgAll = (vals: number[]) =>
      vals.reduce((acc, v) => acc + v, 0) / vals.length;

    const outAvg = avgAll(sorted.map((r) => r.output_quality));
    const attAvg = avgAll(sorted.map((r) => r.attendance));
    const teamAvg = avgAll(sorted.map((r) => r.teamwork));
    const overallAvg = ((outAvg + attAvg + teamAvg) / 3).toFixed(1);

    const bestDim = [
      { label: 'Output Quality', score: outAvg },
      { label: 'Attendance', score: attAvg },
      { label: 'Teamwork', score: teamAvg },
    ].sort((a, b) => b.score - a.score)[0];

    return {
      latestMonth: formatMonthLabel(latest.review_month),
      latestAvg,
      overallAvg,
      totalCount: sorted.length,
      bestLabel: bestDim.label,
      bestScore: bestDim.score.toFixed(1),
    };
  }, [reviews]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-slate-200/80 bg-white/80"
            />
          ))}
        </div>
        <div className="h-32 animate-pulse rounded-2xl border border-slate-200/80 bg-white/80" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200/80 bg-white/80" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p className="font-semibold">Unable to load your reviews</p>
        <p className="mt-1">{error}</p>
        <button
          type="button"
          onClick={loadReviews}
          className="mt-3 rounded-xl bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
        >
          Retry
        </button>
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="space-y-6">
        <AIInsightCard reviewCount={0} />
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-dashed border-slate-300 bg-white/90 p-10 text-center shadow-xs"
        >
          <h2 className="text-base font-bold text-slate-900">
            No monthly reviews yet
          </h2>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            Your manager has not submitted a performance check-in for you yet. Once your first review is recorded, your scores, trend chart, and feedback timeline will appear here.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {kpis && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            {
              label: `Latest (${kpis.latestMonth})`,
              value: `${kpis.latestAvg}/5`,
              sub: 'Most recent check-in',
            },
            {
              label: 'Overall Average',
              value: `${kpis.overallAvg}/5`,
              sub: 'Across all dimensions',
            },
            {
              label: 'Total Check-ins',
              value: String(kpis.totalCount),
              sub: 'Monthly reviews logged',
            },
            {
              label: 'Top Strength',
              value: kpis.bestLabel,
              sub: `${kpis.bestScore}/5 average`,
            },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.3,
                delay: idx * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="rounded-2xl border border-slate-200/80 bg-white/95 p-3.5 sm:p-4 shadow-sm"
            >
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
                {stat.label}
              </p>
              <p className="mt-1 text-lg sm:text-xl font-bold tracking-tight text-slate-900 tabular-nums truncate">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11px] sm:text-xs text-slate-500 truncate">
                {stat.sub}
              </p>
            </motion.div>
          ))}
        </div>
      )}

      <AIInsightCard reviewCount={reviews.length} />
      <TrendChart reviews={reviews} />
      <Timeline reviews={reviews} />
    </div>
  );
}
