interface ScoreBarProps {
  label: string;
  score: number;
}

export function ScoreBar({ label, score }: ScoreBarProps) {
  const percentage = Math.min(100, Math.max(0, (score / 5) * 100));
  const barColor =
    score >= 4
      ? 'bg-emerald-500'
      : score === 3
        ? 'bg-sky-500'
        : 'bg-amber-500';

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-medium text-slate-700">
        <span>{label}</span>
        <span className="tabular-nums font-semibold text-slate-900">
          {score}/5
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
