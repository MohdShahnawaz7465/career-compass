'use client';

import { Compass, ShieldCheck, FolderGit2, Sparkles, UserCheck } from 'lucide-react';

const STAGES = [
  { icon: Compass, label: '1. Try', desc: 'Test-drive a real task' },
  { icon: ShieldCheck, label: '2. Verify', desc: 'Honest 10-Q skill check' },
  { icon: Sparkles, label: '3. Build', desc: 'Adaptive AI roadmap' },
  { icon: FolderGit2, label: '4. Prove', desc: 'GitHub proof-of-work' },
];

export default function HeroBanner({
  onLoadSample,
}: {
  onLoadSample: () => void;
}) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-stone-200 dark:border-stone-800 bg-gradient-to-br from-white via-[#FFFDF9] to-amber-50/70 dark:from-stone-900 dark:via-stone-900 dark:to-amber-950/30 p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="max-w-xl space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100/90 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 text-[11px] font-bold uppercase tracking-wider">
            Honest Career Readiness Companion
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 dark:text-stone-50 leading-tight">
            Stop guessing what to learn. <span className="text-amber-700 dark:text-amber-400">Prove</span> you&apos;re job-ready.
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
            Explore 13 career tracks across Tech, Hardware, Healthcare, Business, Marketing, and Design. Claiming a skill only gives 20% credit — quizzes verify 60%, and shipped projects unlock 100%.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onLoadSample}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold shadow-sm cursor-pointer transition"
            >
              <UserCheck className="w-4 h-4" />
              Try Sample Student
            </button>
            <a
              href="#onboarding-form"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-100 text-xs font-semibold transition"
            >
              Fill My Profile ↓
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 shrink-0 lg:w-[340px]">
          {STAGES.map(({ icon: Icon, label, desc }) => (
            <div
              key={label}
              className="p-3.5 rounded-2xl bg-white/90 dark:bg-stone-950/70 border border-stone-200 dark:border-stone-800 space-y-1"
            >
              <Icon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <div className="text-xs font-bold text-stone-900 dark:text-stone-100">{label}</div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">{desc}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
