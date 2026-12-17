'use client';

import { motion } from 'framer-motion';
import { toYearMonth, type ReviewRecord } from '@/lib/schemas';
import { ScoreBar } from './ScoreBar';

interface TimelineProps {
  reviews: ReviewRecord[];
}

function formatMonthTitle(dateStr: string): string {
  const ym = toYearMonth(dateStr);
  const [y, m] = ym.split('-');
  const d = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
  return d.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function Timeline({ reviews }: TimelineProps) {
  // Always sort by review_month DESC (never created_at) so backfilled months appear in order
  const sorted = [...reviews].sort((a, b) =>
    b.review_month.localeCompare(a.review_month)
  );

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">Monthly Review Timeline</h2>
        <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-slate-500 border border-slate-200/80 tabular-nums">
          Sorted newest month first · {sorted.length}{' '}
          {sorted.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div className="relative space-y-4 before:absolute before:left-2.5 sm:before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-sky-300 before:via-slate-200 before:to-transparent">
        {sorted.map((rev, idx) => {
          const avg = (
            (rev.output_quality + rev.attendance + rev.teamwork) /
            3
          ).toFixed(1);

          return (
            <motion.article
              key={rev.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: 0.3,
                delay: Math.min(idx * 0.06, 0.35),
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative pl-7 sm:pl-10"
            >
              <span className="absolute left-1 sm:left-2.5 top-6 h-3 w-3 rounded-full border-2 border-white bg-sky-600 ring-2 ring-sky-200" />
              <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 sm:p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {formatMonthTitle(rev.review_month)}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Recorded{' '}
                      {new Date(rev.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800 tabular-nums">
                    Average {avg} / 5
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <ScoreBar label="Output Quality" score={rev.output_quality} />
                  <ScoreBar label="Attendance" score={rev.attendance} />
                  <ScoreBar label="Teamwork" score={rev.teamwork} />
                </div>

                <div className="rounded-xl bg-slate-50/90 px-4 py-3 text-sm text-slate-700 leading-relaxed">
                  {rev.comment}
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
