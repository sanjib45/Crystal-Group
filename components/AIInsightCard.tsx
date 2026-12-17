'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { TrendSummaryOutput } from '@/lib/schemas';

interface AIInsightCardProps {
  reviewCount: number;
}

type InsightResponse = TrendSummaryOutput & {
  source: 'gemini' | 'cache' | 'fallback';
};

export function AIInsightCard({ reviewCount }: AIInsightCardProps) {
  const [insight, setInsight] = useState<InsightResponse | null>(null);
  const [loading, setLoading] = useState(reviewCount > 0);

  useEffect(() => {
    if (reviewCount === 0) {
      return;
    }

    let cancelled = false;

    fetch('/api/ai/trend-summary')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && data.summary) {
          setInsight(data);
        }
      })
      .catch(() => {
        // Non-blocking: timeline and chart remain usable
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reviewCount]);

  if (reviewCount === 0) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/40 p-6 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-sky-600" />
          <h2 className="text-base font-bold text-slate-900">AI Insights</h2>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Once your manager submits monthly check-ins, AI Insights will summarize your strengths and focus areas here.
        </p>
      </motion.section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/50 p-6 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-sky-600" />
          <h2 className="text-base font-bold text-slate-900">AI Insights</h2>
        </div>
        {insight && (
          <span className="rounded-full border border-sky-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-sky-800">
            {insight.source === 'fallback'
              ? 'Rule-based summary'
              : insight.source === 'cache'
                ? 'Gemini AI · Cached'
                : 'Gemini AI'}
          </span>
        )}
      </div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-2 animate-pulse"
          >
            <div className="h-4 w-full rounded bg-sky-100" />
            <div className="h-4 w-5/6 rounded bg-sky-100" />
          </motion.div>
        ) : insight ? (
          <motion.div
            key="content"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <p className="text-sm text-slate-700 leading-relaxed">{insight.summary}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Key Strengths
                </p>
                <ul className="mt-1.5 list-disc pl-4 text-xs text-emerald-900 space-y-1">
                  {insight.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  Focus Areas
                </p>
                <ul className="mt-1.5 list-disc pl-4 text-xs text-amber-900 space-y-1">
                  {insight.focus_areas.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.p
            key="unavailable"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-sm text-slate-600"
          >
            AI summary is currently unavailable. Your full score chart and feedback timeline are shown below.
          </motion.p>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
