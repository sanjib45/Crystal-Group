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
        <span className="text-xs text-slate-500">
          Sorted newest month first ({sorted.length}{' '}
          {sorted.length === 1 ? 'entry' : 'entries'})
        </span>
      </div>

      <div className="relative space-y-4 before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
        {sorted.map((rev) => {
          const avg = (
            (rev.output_quality + rev.attendance + rev.teamwork) /
            3
          ).toFixed(1);

          return (
            <article
              key={rev.id}
              className="relative pl-10"
            >
              <span className="absolute left-2.5 top-6 h-3 w-3 rounded-full border-2 border-white bg-sky-600 ring-2 ring-sky-100" />
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {formatMonthTitle(rev.review_month)}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Recorded {new Date(rev.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
                    Average {avg} / 5
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <ScoreBar label="Output Quality" score={rev.output_quality} />
                  <ScoreBar label="Attendance" score={rev.attendance} />
                  <ScoreBar label="Teamwork" score={rev.teamwork} />
                </div>

                <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700 leading-relaxed">
                  {rev.comment}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
