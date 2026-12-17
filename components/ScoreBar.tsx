'use client';

import { motion } from 'framer-motion';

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
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-medium text-slate-600">
        <span>{label}</span>
        <span className="tabular-nums font-bold text-slate-900">
          {score}
          <span className="font-normal text-slate-400">/5</span>
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={`h-full rounded-full ${barColor}`}
        />
      </div>
    </div>
  );
}
