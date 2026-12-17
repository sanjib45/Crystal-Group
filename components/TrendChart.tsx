'use client';

import { motion } from 'framer-motion';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toYearMonth, type ReviewRecord } from '@/lib/schemas';

interface TrendChartProps {
  reviews: ReviewRecord[];
}

function formatShortMonth(dateStr: string): string {
  const ym = toYearMonth(dateStr);
  const [y, m] = ym.split('-');
  const d = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
  return d.toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  });
}

export function TrendChart({ reviews }: TrendChartProps) {
  if (reviews.length === 0) return null;

  // Sort chronologically (oldest -> newest) by review_month
  const chronological = [...reviews].sort((a, b) =>
    a.review_month.localeCompare(b.review_month)
  );

  const data = chronological.map((r) => ({
    month: formatShortMonth(r.review_month),
    'Output Quality': r.output_quality,
    Attendance: r.attendance,
    Teamwork: r.teamwork,
  }));

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Performance Trend (1–5)
          </h2>
          <p className="text-xs text-slate-500">
            Monthly progression across Output Quality, Attendance, and Teamwork
          </p>
        </div>
      </div>

      <div className="h-56 sm:h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 12, fill: '#475569' }}
              stroke="#cbd5e1"
            />
            <YAxis
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              tick={{ fontSize: 12, fill: '#475569' }}
              stroke="#cbd5e1"
            />
            <Tooltip
              contentStyle={{
                borderRadius: '0.75rem',
                borderColor: '#e2e8f0',
                fontSize: '0.75rem',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
            <Line
              type="monotone"
              dataKey="Output Quality"
              stroke="#0284c7"
              strokeWidth={2.5}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
            <Line
              type="monotone"
              dataKey="Attendance"
              stroke="#10b981"
              strokeWidth={2.5}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
            <Line
              type="monotone"
              dataKey="Teamwork"
              stroke="#6366f1"
              strokeWidth={2.5}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </motion.section>
  );
}
