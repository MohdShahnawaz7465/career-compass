'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Flame } from 'lucide-react';
import type { StudyLogEntry } from '@/types/career';

export default function StudyChart({ logs }: { logs: StudyLogEntry[] }) {
  if (!logs.length) return null;

  const grouped = new Map<string, number>();
  [...logs].reverse().forEach((entry) => {
    const key = entry.weekLabel || entry.date;
    grouped.set(key, (grouped.get(key) || 0) + entry.hours);
  });

  const data = Array.from(grouped.entries()).map(([label, hours]) => ({
    label,
    hours,
  }));
  const totalHours = logs.reduce((sum, entry) => sum + entry.hours, 0);
  const uniqueDays = new Set(logs.map((entry) => entry.date)).size;

  return (
    <div className="pt-3 border-t border-stone-100 dark:border-stone-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-stone-800 dark:text-stone-200">
          Hours by Week
        </span>
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 font-semibold">
            Total: {totalHours}h
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300 font-semibold">
            <Flame className="w-3 h-3" /> {uniqueDays} active day{uniqueDays === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      <div className="h-[160px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#78716C' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#78716C' }} />
            <Tooltip
              formatter={(value) => [`${value}h`, 'Study Time']}
              contentStyle={{
                borderRadius: 12,
                border: '1px solid #E7E5E4',
                fontSize: 12,
              }}
            />
            <Bar dataKey="hours" fill="#D97706" radius={[6, 6, 0, 0]} maxBarSize={42} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
