'use client';

import { useState, type FormEvent } from 'react';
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

function ScoreSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (score: number) => void;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        <span className="text-xs font-semibold text-sky-700">{value} / 5</span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((num) => {
          const active = value === num;
          return (
            <button
              key={num}
              type="button"
              onClick={() => onChange(num)}
              className={`rounded-lg border py-2 text-sm font-semibold transition ${
                active
                  ? 'border-sky-700 bg-sky-700 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {num}
            </button>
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
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPreview, setAiPreview] = useState<
    (ReviewAssistOutput & { source: 'gemini' | 'fallback' }) | null
  >(null);

  const trimmedComment = comment.trim();
  const isDuplicateMonth = reviewedSet.has(reviewMonth);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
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
        return;
      }

      setComment('');
      setAiPreview(null);
      onToast(
        'success',
        `Saved ${formatMonthLabel(reviewMonth)} review for ${selectedEmployee?.name ?? 'employee'}.`
      );
      onReviewSubmitted(data.review);
    } catch {
      onToast('error', 'Network error while saving review.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleImproveWithAI() {
    setFieldError(null);
    if (trimmedComment.length < 10) {
      setFieldError('Write at least 10 characters before using Improve with AI.');
      return;
    }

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
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
    >
      <div>
        <h2 className="text-lg font-bold text-slate-900">Submit Monthly Review</h2>
        <p className="text-xs text-slate-500">
          Score 1–5 across all three dimensions. Already-reviewed and future months are disabled.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="employee-select"
            className="block text-sm font-medium text-slate-700"
          >
            Employee
          </label>
          <select
            id="employee-select"
            value={selectedEmployeeId}
            onChange={(e) => onSelectEmployee(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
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
            className="block text-sm font-medium text-slate-700"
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
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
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

      <div className="space-y-4 rounded-lg bg-slate-50 p-4 border border-slate-200/80">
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
            className="block text-sm font-medium text-slate-700"
          >
            Written Feedback
          </label>
          <span
            className={`text-xs ${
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
          className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
        />
      </div>

      {fieldError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {fieldError}
        </div>
      )}

      {aiPreview && (
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-800">
              AI Feedback Review
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200">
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
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={() => {
                setComment(aiPreview.improved_comment);
                setAiPreview(null);
              }}
              className="rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800"
            >
              Accept Suggestion
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={handleImproveWithAI}
          disabled={aiLoading || submitting || trimmedComment.length < 10}
          title={
            trimmedComment.length < 10
              ? 'Write at least 10 characters first'
              : 'Check score consistency and refine phrasing with Gemini'
          }
          className="rounded-lg border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
        >
          {aiLoading ? 'Analyzing draft...' : 'Improve with AI'}
        </button>

        <button
          type="submit"
          disabled={submitting || isDuplicateMonth}
          className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Submitting...' : 'Submit Review'}
        </button>
      </div>
    </form>
  );
}
