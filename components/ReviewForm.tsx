'use client';

import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ConfirmModal } from './ConfirmModal';
import type {
  ReviewAssistOutput,
  ReviewRecord,
  TeamMemberSummary,
} from '@/lib/schemas';

interface ReviewFormProps {
  employees: TeamMemberSummary[];
  selectedEmployeeId: string;
  currentMonth: string;
  previousReview?: ReviewRecord;
  onSelectEmployee: (employeeId: string) => void;
  onReviewSubmitted: (review: ReviewRecord) => void;
  onToast: (type: 'success' | 'error', message: string) => void;
}

function getSelectableMonths(currentMonth: string, count = 12): string[] {
  const [yearStr, monthStr] = currentMonth.split('-');
  let year = Number(yearStr);
  let month = Number(monthStr);
  const months: string[] = [];

  for (let i = 0; i < count; i += 1) {
    const mm = String(month).padStart(2, '0');
    months.push(`${year}-${mm}`);
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }
  }
  return months;
}

function formatMonthLabel(yyyyMm: string): string {
  const [yearStr, monthStr] = yyyyMm.split('-');
  const date = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, 1));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

const SCORE_LABELS: Record<number, string> = {
  1: 'Needs focus',
  2: 'Below bar',
  3: 'Solid',
  4: 'Strong',
  5: 'Exceptional',
};

function ScoreSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (score: number) => void;
}) {
  const activeStyle =
    value >= 4
      ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
      : value === 3
        ? 'border-sky-600 bg-sky-600 text-white shadow-sm shadow-sky-600/20'
        : 'border-amber-500 bg-amber-500 text-white shadow-sm shadow-amber-500/20';

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          {label}
        </span>
        <span className="text-xs font-semibold text-slate-700 tabular-nums">
          {value}/5 · <span className="text-slate-500 font-medium">{SCORE_LABELS[value]}</span>
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((num) => {
          const active = value === num;
          return (
            <motion.button
              key={num}
              type="button"
              onClick={() => onChange(num)}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 450, damping: 25 }}
              className={`rounded-xl border py-2 text-sm font-bold tabular-nums transition-colors ${
                active
                  ? activeStyle
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {num}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export function ReviewForm({
  employees,
  selectedEmployeeId,
  currentMonth,
  previousReview,
  onSelectEmployee,
  onReviewSubmitted,
  onToast,
}: ReviewFormProps) {
  const selectableMonths = getSelectableMonths(currentMonth, 12);
  const selectedEmployee = employees.find((e) => e.id === selectedEmployeeId);
  const reviewedSet = new Set(selectedEmployee?.reviewedMonths ?? []);

  const firstAvailableMonth =
    selectableMonths.find((m) => !reviewedSet.has(m)) ?? selectableMonths[0];

  const [reviewMonth, setReviewMonth] = useState(firstAvailableMonth);
  const [outputQuality, setOutputQuality] = useState(4);
  const [attendance, setAttendance] = useState(4);
  const [teamwork, setTeamwork] = useState(4);
  const [comment, setComment] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPreview, setAiPreview] = useState<
    (ReviewAssistOutput & { source: 'gemini' | 'fallback' }) | null
  >(null);

  const trimmedComment = comment.trim();
  const isDuplicateMonth = reviewedSet.has(reviewMonth);

  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFieldError(null);

    if (!selectedEmployeeId) {
      setFieldError('Please select an employee.');
      return;
    }
    if (isDuplicateMonth) {
      setFieldError(`A review for ${formatMonthLabel(reviewMonth)} already exists.`);
      return;
    }
    if (trimmedComment.length < 10) {
      setFieldError('Please write at least 10 characters of feedback.');
      return;
    }

    setConfirmOpen(true);
  }

  async function executeSubmitReview() {
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: selectedEmployeeId,
          reviewMonth,
          outputQuality,
          attendance,
          teamwork,
          comment: trimmedComment,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.error ?? 'Failed to submit review.';
        setFieldError(msg);
        onToast('error', msg);
        setConfirmOpen(false);
        return;
      }

      setConfirmOpen(false);
      setComment('');
      setAiPreview(null);
      onToast(
        'success',
        `Saved ${formatMonthLabel(reviewMonth)} review for ${selectedEmployee?.name ?? 'employee'}.`
      );
      onReviewSubmitted(data.review);
    } catch {
      onToast('error', 'Network error while saving review.');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleImproveWithAI() {
    setFieldError(null);
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/review-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          outputQuality,
          attendance,
          teamwork,
          draftComment: trimmedComment,
          department: selectedEmployee?.department,
          previousReview: previousReview
            ? {
                outputQuality: previousReview.output_quality,
                attendance: previousReview.attendance,
                teamwork: previousReview.teamwork,
                comment: previousReview.comment,
              }
            : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        onToast('error', data.error ?? 'AI assistant could not process your draft.');
        return;
      }

      setAiPreview(data);
    } catch {
      onToast('error', 'Network error while reaching AI assistant.');
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <>
      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onSubmit={handleFormSubmit}
        className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-sm space-y-5"
      >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Submit Monthly Review
          </h2>
          <p className="text-xs text-slate-500">
            Score 1–5 across three dimensions. Already-reviewed and future months are disabled.
          </p>
        </div>
        {selectedEmployee && (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {selectedEmployee.department}
          </span>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="employee-select"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Employee
          </label>
          <select
            id="employee-select"
            value={selectedEmployeeId}
            onChange={(e) => onSelectEmployee(e.target.value)}
            className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-medium text-slate-900 transition focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-600/10"
          >
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({emp.department})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="month-select"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Review Month
          </label>
          <select
            id="month-select"
            value={reviewMonth}
            onChange={(e) => {
              setReviewMonth(e.target.value);
              setFieldError(null);
            }}
            className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm font-medium text-slate-900 transition focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-600/10"
          >
            {selectableMonths.map((m) => {
              const taken = reviewedSet.has(m);
              return (
                <option key={m} value={m} disabled={taken}>
                  {formatMonthLabel(m)} {taken ? '(Already reviewed)' : ''}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
        <ScoreSelector
          label="Output Quality"
          value={outputQuality}
          onChange={setOutputQuality}
        />
        <ScoreSelector
          label="Attendance"
          value={attendance}
          onChange={setAttendance}
        />
        <ScoreSelector
          label="Teamwork"
          value={teamwork}
          onChange={setTeamwork}
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label
            htmlFor="review-comment"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Written Feedback
          </label>
          <span
            className={`text-xs font-medium tabular-nums ${
              trimmedComment.length >= 10 ? 'text-emerald-700' : 'text-slate-400'
            }`}
          >
            {trimmedComment.length}/10 min chars
          </span>
        </div>
        <textarea
          id="review-comment"
          rows={4}
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            if (fieldError) setFieldError(null);
          }}
          placeholder="Describe concrete outcomes, attendance observations, and collaboration examples..."
          className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-600/10"
        />
      </div>

      <AnimatePresence>
        {fieldError && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            role="alert"
            className="overflow-hidden rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {fieldError}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {aiPreview && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-xl border border-sky-200 bg-gradient-to-br from-sky-50/90 to-indigo-50/40 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-800">
                <span className="h-2 w-2 rounded-full bg-sky-600" />
                AI Feedback Review
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                {aiPreview.source === 'gemini' ? 'Gemini AI' : 'Rule-based check'}
              </span>
            </div>

            {aiPreview.consistency_flags.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-1">
                <p className="text-xs font-bold text-amber-900">
                  Score-to-Comment Consistency Check
                </p>
                <ul className="list-disc pl-4 text-xs text-amber-800 space-y-0.5">
                  {aiPreview.consistency_flags.map((flag, i) => (
                    <li key={i}>{flag}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-1">
                Suggested Comment
              </p>
              <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800 leading-relaxed">
                {aiPreview.improved_comment}
              </p>
            </div>

            {aiPreview.missing_specifics.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-1">
                  Consider Adding
                </p>
                <ul className="list-disc pl-4 text-xs text-slate-600 space-y-0.5">
                  {aiPreview.missing_specifics.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAiPreview(null)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Dismiss
              </button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  setComment(aiPreview.improved_comment);
                  setAiPreview(null);
                }}
                className="rounded-lg bg-sky-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-800"
              >
                Accept Suggestion
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1">
        <motion.button
          type="button"
          onClick={handleImproveWithAI}
          disabled={aiLoading || submitting}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          title="Generate or refine review feedback with Gemini based on the selected scores"
          className="w-full sm:w-auto rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-sky-800 transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
        >
          {aiLoading ? 'Generating...' : 'Improve with AI'}
        </motion.button>

        <motion.button
          type="submit"
          disabled={submitting || isDuplicateMonth}
          whileHover={!submitting && !isDuplicateMonth ? { y: -1 } : undefined}
          whileTap={!submitting && !isDuplicateMonth ? { scale: 0.98 } : undefined}
          className="w-full sm:w-auto rounded-xl bg-gradient-to-r from-slate-900 to-sky-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-slate-800 hover:to-sky-700 focus:outline-none focus:ring-4 focus:ring-sky-600/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Submitting...' : 'Submit Review'}
        </motion.button>
      </div>
    </motion.form>

      <ConfirmModal
        open={confirmOpen}
        title="Confirm Monthly Review"
        description="Please verify the details below before saving."
        confirmLabel="Confirm & Submit"
        loading={submitting}
        onConfirm={executeSubmitReview}
        onCancel={() => setConfirmOpen(false)}
      >
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Employee</span>
            <span className="font-bold text-slate-900">
              {selectedEmployee?.name} ({selectedEmployee?.department})
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Review Month</span>
            <span className="font-bold text-slate-900">
              {formatMonthLabel(reviewMonth)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-2.5 text-center">
            <div className="rounded-lg bg-white p-2 border border-slate-200/80">
              <p className="text-[10px] font-semibold uppercase text-slate-500">
                Output
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                {outputQuality}/5
              </p>
            </div>
            <div className="rounded-lg bg-white p-2 border border-slate-200/80">
              <p className="text-[10px] font-semibold uppercase text-slate-500">
                Attendance
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                {attendance}/5
              </p>
            </div>
            <div className="rounded-lg bg-white p-2 border border-slate-200/80">
              <p className="text-[10px] font-semibold uppercase text-slate-500">
                Teamwork
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                {teamwork}/5
              </p>
            </div>
          </div>
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
            Once submitted, this month&apos;s review is locked and cannot be duplicated.
          </p>
        </div>
      </ConfirmModal>
    </>
  );
}
