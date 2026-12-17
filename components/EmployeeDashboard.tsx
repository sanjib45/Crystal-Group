'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ReviewRecord } from '@/lib/schemas';
import { AIInsightCard } from './AIInsightCard';
import { TrendChart } from './TrendChart';
import { Timeline } from './Timeline';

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

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p className="font-semibold">Unable to load your reviews</p>
        <p className="mt-1">{error}</p>
        <button
          type="button"
          onClick={loadReviews}
          className="mt-3 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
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
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-base font-bold text-slate-900">
            No monthly reviews yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your manager has not submitted a performance check-in for you yet. Once your first review is recorded, your scores, trend chart, and feedback timeline will appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AIInsightCard reviewCount={reviews.length} />
      <TrendChart reviews={reviews} />
      <Timeline reviews={reviews} />
    </div>
  );
}
