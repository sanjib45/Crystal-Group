'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toYearMonth, type ReviewRecord, type TeamMemberSummary } from '@/lib/schemas';
import { ReviewForm } from './ReviewForm';
import { ScoreBar } from './ScoreBar';

interface ToastState {
  id: number;
  type: 'success' | 'error';
  message: string;
}

type RosterFilter = 'all' | 'pending' | 'reviewed';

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
  const [mobileTab, setMobileTab] = useState<'roster' | 'review'>('roster');
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<RosterFilter>('all');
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
        const nextMonths = Array.from(new Set([ym, ...emp.reviewedMonths]))
          .sort()
          .reverse();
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
  const pendingCount = employees.length - reviewedCount;
  const completionPct = Math.round(
    (reviewedCount / Math.max(1, employees.length)) * 100
  );

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      if (filter === 'pending' && emp.reviewedThisMonth) return false;
      if (filter === 'reviewed' && !emp.reviewedThisMonth) return false;
      if (!q) return true;
      return (
        emp.name.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q)
      );
    });
  }, [employees, filter, searchQuery]);

  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId);

  if (teamLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 h-[520px] animate-pulse rounded-2xl border border-slate-200/80 bg-white/80" />
        <div className="lg:col-span-8 h-[520px] animate-pulse rounded-2xl border border-slate-200/80 bg-white/80" />
      </div>
    );
  }

  if (teamError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p className="font-semibold">Unable to load team roster</p>
        <p className="mt-1">{teamError}</p>
        <button
          type="button"
          onClick={loadTeam}
          className="mt-3 rounded-xl bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            role="status"
            className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 sm:max-w-sm z-50 rounded-2xl border px-4 py-3 text-sm font-medium shadow-xl backdrop-blur-md ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900'
                : 'border-red-200 bg-red-50/95 text-red-900'
            }`}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile-only Tab Switcher (< lg) */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200/80 bg-white/90 p-1.5 shadow-xs lg:hidden">
        {(
          [
            { id: 'roster', label: `Team Roster (${employees.length})` },
            { id: 'review', label: selectedEmployee ? `Review: ${selectedEmployee.name.split(' ')[0]}` : 'Review Form' },
          ] as const
        ).map((tab) => {
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileTab(tab.id)}
              className={`relative rounded-xl py-2 text-xs font-semibold transition-colors ${
                active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobileManagerTab"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-slate-900 to-sky-800 shadow-xs"
                />
              )}
              <span className="relative z-10 truncate px-2">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: 20-employee roster with search, filters, and animated completion */}
        <aside
          className={`${
            mobileTab === 'roster' ? 'flex' : 'hidden'
          } lg:flex lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm flex-col`}
        >
          <div className="space-y-3 pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Team Roster</h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  {reviewedCount}/{employees.length} reviewed ·{' '}
                  {currentMonth ? formatMonth(currentMonth) : 'this month'}
                </p>
              </div>
              <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 tabular-nums">
                {completionPct}%
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${completionPct}%` }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-500"
              />
            </div>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or department..."
              aria-label="Search team roster"
              className="block w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 transition focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-600/10"
            />

            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
              {(
                [
                  { id: 'all', label: `All (${employees.length})` },
                  { id: 'pending', label: `Pending (${pendingCount})` },
                  { id: 'reviewed', label: `Done (${reviewedCount})` },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`relative rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                      active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="rosterFilterPill"
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-white shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <ul className="glacier-scroll mt-3 max-h-[500px] space-y-1.5 overflow-y-auto pr-1">
            {filteredEmployees.length === 0 ? (
              <li className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                No matching employees.
              </li>
            ) : (
              filteredEmployees.map((emp) => {
                const isSelected = emp.id === selectedEmployeeId;
                return (
                  <li key={emp.id}>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={() => {
                        setReviewsLoading(true);
                        setSelectedEmployeeId(emp.id);
                        setMobileTab('review');
                      }}
                      className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                        isSelected
                          ? 'border-sky-600 bg-sky-50/80 shadow-2xs'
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
                    </motion.button>
                  </li>
                );
              })
            )}
          </ul>
        </aside>

        {/* Right column: Review Form + Recent History */}
        <section
          className={`${
            mobileTab === 'review' ? 'block' : 'hidden'
          } lg:block lg:col-span-8 space-y-6`}
        >
          {selectedEmployeeId && currentMonth && (
            <ReviewForm
              key={selectedEmployeeId}
              employees={employees}
              selectedEmployeeId={selectedEmployeeId}
              currentMonth={currentMonth}
              previousReview={reviews[0]}
              onSelectEmployee={(id) => {
                setReviewsLoading(true);
                setSelectedEmployeeId(id);
              }}
              onReviewSubmitted={handleReviewSubmitted}
              onToast={showToast}
            />
          )}

          <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Recent Reviews — {selectedEmployee?.name ?? 'Employee'}
              </h3>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
                {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
              </span>
            </div>

            {reviewsLoading ? (
              <div className="space-y-3">
                <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
              </div>
            ) : reviews.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                No reviews recorded yet for this employee.
              </p>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev, idx) => {
                  const avg = (
                    (rev.output_quality + rev.attendance + rev.teamwork) /
                    3
                  ).toFixed(1);
                  return (
                    <motion.article
                      key={rev.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.05, 0.25) }}
                      className="rounded-xl border border-slate-200/90 bg-white p-4 space-y-3 transition hover:border-slate-300"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">
                          {formatMonth(rev.review_month)}
                        </span>
                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-800 tabular-nums">
                          Avg {avg}/5
                        </span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <ScoreBar label="Output Quality" score={rev.output_quality} />
                        <ScoreBar label="Attendance" score={rev.attendance} />
                        <ScoreBar label="Teamwork" score={rev.teamwork} />
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {rev.comment}
                      </p>
                    </motion.article>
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
