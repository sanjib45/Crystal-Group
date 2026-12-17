'use client';

import { useCallback, useEffect, useState } from 'react';
import { toYearMonth, type ReviewRecord, type TeamMemberSummary } from '@/lib/schemas';
import { ReviewForm } from './ReviewForm';
import { ScoreBar } from './ScoreBar';

interface ToastState {
  id: number;
  type: 'success' | 'error';
  message: string;
}

function formatMonth(dateStr: string): string {
  const ym = toYearMonth(dateStr);
  const [y, m] = ym.split('-');
  const d = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
  return d.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function ManagerDashboard() {
  const [employees, setEmployees] = useState<TeamMemberSummary[]>([]);
  const [currentMonth, setCurrentMonth] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [teamLoading, setTeamLoading] = useState(true);
  const [teamError, setTeamError] = useState<string | null>(null);

  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4500);
  }, []);

  const loadTeam = useCallback(async () => {
    setTeamLoading(true);
    setTeamError(null);
    try {
      const res = await fetch('/api/team');
      const data = await res.json();
      if (!res.ok) {
        setTeamError(data.error ?? 'Failed to load team roster.');
        return;
      }
      const list: TeamMemberSummary[] = data.employees ?? [];
      setEmployees(list);
      setCurrentMonth(data.currentMonth ?? '');
      if (list.length > 0) {
        setSelectedEmployeeId((prev) => {
          if (prev && list.some((e) => e.id === prev)) return prev;
          const firstPending = list.find((e) => !e.reviewedThisMonth);
          return (firstPending ?? list[0]).id;
        });
      }
    } catch {
      setTeamError('Network error while loading team.');
    } finally {
      setTeamLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/team')
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok) {
          setTeamError(data.error ?? 'Failed to load team roster.');
          return;
        }
        const list: TeamMemberSummary[] = data.employees ?? [];
        setEmployees(list);
        setCurrentMonth(data.currentMonth ?? '');
        if (list.length > 0) {
          setSelectedEmployeeId((prev) => {
            if (prev && list.some((e) => e.id === prev)) return prev;
            const firstPending = list.find((e) => !e.reviewedThisMonth);
            return (firstPending ?? list[0]).id;
          });
        }
      })
      .catch(() => {
        if (!cancelled) setTeamError('Network error while loading team.');
      })
      .finally(() => {
        if (!cancelled) setTeamLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedEmployeeId) return;
    let cancelled = false;
    fetch(`/api/reviews?employeeId=${encodeURIComponent(selectedEmployeeId)}`)
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!cancelled && ok) {
          setReviews(data.reviews ?? []);
        }
      })
      .finally(() => {
        if (!cancelled) setReviewsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedEmployeeId]);

  function handleReviewSubmitted(review: ReviewRecord) {
    const ym = toYearMonth(review.review_month);
    setEmployees((prev) =>
      prev.map((emp) => {
        if (emp.id !== review.employee_id) return emp;
        const nextMonths = Array.from(new Set([ym, ...emp.reviewedMonths])).sort().reverse();
        return {
          ...emp,
          reviewedMonths: nextMonths,
          reviewedThisMonth: nextMonths.includes(currentMonth),
        };
      })
    );
    setReviews((prev) =>
      [review, ...prev].sort((a, b) => b.review_month.localeCompare(a.review_month))
    );
  }

  const reviewedCount = employees.filter((e) => e.reviewedThisMonth).length;
  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId);

  if (teamLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 h-96 animate-pulse rounded-xl bg-white border border-slate-200" />
        <div className="lg:col-span-8 h-96 animate-pulse rounded-xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (teamError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p className="font-semibold">Unable to load team roster</p>
        <p className="mt-1">{teamError}</p>
        <button
          type="button"
          onClick={loadTeam}
          className="mt-3 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {toast.message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: 20-employee roster */}
        <aside className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Team Roster</h2>
              <p className="text-xs text-slate-500">
                {reviewedCount}/{employees.length} reviewed for{' '}
                {currentMonth ? formatMonth(currentMonth) : 'this month'}
              </p>
            </div>
            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
              {Math.round((reviewedCount / Math.max(1, employees.length)) * 100)}%
            </span>
          </div>

          <ul className="max-h-[540px] space-y-1.5 overflow-y-auto pr-1">
            {employees.map((emp) => {
              const isSelected = emp.id === selectedEmployeeId;
              return (
                <li key={emp.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedEmployeeId(emp.id)}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                      isSelected
                        ? 'border-sky-600 bg-sky-50/70'
                        : 'border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {emp.name}
                      </span>
                      {emp.reviewedThisMonth ? (
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Reviewed
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          Pending
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{emp.department}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Right column: Review Form + Recent History */}
        <section className="lg:col-span-8 space-y-6">
          {selectedEmployeeId && currentMonth && (
            <ReviewForm
              key={selectedEmployeeId}
              employees={employees}
              selectedEmployeeId={selectedEmployeeId}
              currentMonth={currentMonth}
              previousReview={reviews[0]}
              onSelectEmployee={setSelectedEmployeeId}
              onReviewSubmitted={handleReviewSubmitted}
              onToast={showToast}
            />
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Recent Reviews — {selectedEmployee?.name ?? 'Employee'}
              </h3>
              <span className="text-xs text-slate-500">
                {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
              </span>
            </div>

            {reviewsLoading ? (
              <p className="text-sm text-slate-500">Loading history...</p>
            ) : reviews.length === 0 ? (
              <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                No reviews recorded yet for this employee.
              </p>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => {
                  const avg = (
                    (rev.output_quality + rev.attendance + rev.teamwork) /
                    3
                  ).toFixed(1);
                  return (
                    <article
                      key={rev.id}
                      className="rounded-lg border border-slate-200 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">
                          {formatMonth(rev.review_month)}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          Avg {avg}/5
                        </span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <ScoreBar label="Output Quality" score={rev.output_quality} />
                        <ScoreBar label="Attendance" score={rev.attendance} />
                        <ScoreBar label="Teamwork" score={rev.teamwork} />
                      </div>
                      <p className="text-sm text-slate-700">{rev.comment}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
