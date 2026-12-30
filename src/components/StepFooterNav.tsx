'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { AppStep } from '@/types/career';

const STEP_LABELS: Record<AppStep, string> = {
  1: 'Onboarding',
  2: 'Test Drive',
  3: 'Skill Check',
  4: 'Roadmap',
  5: 'Projects',
  6: 'Interview Coach',
  7: 'Jobs & Links',
};

export default function StepFooterNav({
  currentStep,
  onSelectStep,
}: {
  currentStep: AppStep;
  onSelectStep: (step: AppStep) => void;
}) {
  const prev = currentStep > 1 ? ((currentStep - 1) as AppStep) : null;
  const next = currentStep < 7 ? ((currentStep + 1) as AppStep) : null;

  return (
    <nav
      aria-label="Step pagination"
      className="no-print mt-8 pt-5 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3"
    >
      {prev ? (
        <button
          type="button"
          onClick={() => onSelectStep(prev)}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-semibold text-stone-700 dark:text-stone-200 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Previous:</span> {STEP_LABELS[prev]}
        </button>
      ) : (
        <div />
      )}

      <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
        Step {currentStep} of 7
      </span>

      {next ? (
        <button
          type="button"
          onClick={() => onSelectStep(next)}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold cursor-pointer"
        >
          <span className="hidden sm:inline">Next:</span> {STEP_LABELS[next]}
          <ArrowRight className="w-4 h-4" />
        </button>
      ) : (
        <div />
      )}
    </nav>
  );
}
