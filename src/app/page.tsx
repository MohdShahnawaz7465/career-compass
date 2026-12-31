'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Award, Check, Moon, RotateCcw, Sun, User } from 'lucide-react';
import { useCareerStore } from '@/store/useCareerStore';
import type { AppStep } from '@/types/career';
import AccountModal from '@/components/AccountModal';
import ConfirmDialog from '@/components/ConfirmDialog';
import SkillPassportModal from '@/components/SkillPassportModal';
import StepFooterNav from '@/components/StepFooterNav';
import { ToastProvider, useToast } from '@/components/ToastProvider';
import Step1Onboarding from '@/components/Step1Onboarding';
import Step2TestDrive from '@/components/Step2TestDrive';
import Step3Assessment from '@/components/Step3Assessment';
import Step4Roadmap from '@/components/Step4Roadmap';
import Step5Projects from '@/components/Step5Projects';
import Step6Interview from '@/components/Step6Interview';
import Step7Jobs from '@/components/Step7Jobs';

const STEPS: { id: AppStep; label: string; shortLabel: string }[] = [
  { id: 1, label: '1. Onboarding', shortLabel: '1. Profile' },
  { id: 2, label: '2. Test Drive', shortLabel: '2. Try' },
  { id: 3, label: '3. Skill Check', shortLabel: '3. Quiz' },
  { id: 4, label: '4. Roadmap', shortLabel: '4. Plan' },
  { id: 5, label: '5. Projects', shortLabel: '5. Build' },
  { id: 6, label: '6. Interview Coach', shortLabel: '6. Coach' },
  { id: 7, label: '7. Jobs & Links', shortLabel: '7. Jobs' },
];

function CompassShell() {
  const {
    currentStep,
    setStep,
    resetAll,
    getReadinessScore,
    profile,
    quizTaken,
    roadmap,
    projects,
    interviewHistory,
    savedJobs,
  } = useCareerStore();
  const { notify } = useToast();

  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const [accountOpen, setAccountOpen] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const subscribePrefs = (onChange: () => void) => {
    const handler = () => onChange();
    window.addEventListener('storage', handler);
    window.addEventListener('compass-prefs-change', handler);
    return () => {
      window.removeEventListener('storage', handler);
      window.removeEventListener('compass-prefs-change', handler);
    };
  };

  const darkMode = useSyncExternalStore(
    subscribePrefs,
    () => {
      const saved = localStorage.getItem('compass-theme');
      if (saved) return saved === 'dark';
      return Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    },
    () => false
  );

  const hinglish = useSyncExternalStore(
    subscribePrefs,
    () => localStorage.getItem('compass-tagline') === 'hinglish',
    () => false
  );

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle('dark', darkMode);
  }, [mounted, darkMode]);

  useEffect(() => {
    if (mounted) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentStep, mounted]);

  const toggleDarkMode = () => {
    const next = !darkMode;
    localStorage.setItem('compass-theme', next ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', next);
    window.dispatchEvent(new Event('compass-prefs-change'));
  };

  const toggleTagline = () => {
    const next = !hinglish;
    localStorage.setItem('compass-tagline', next ? 'hinglish' : 'en');
    window.dispatchEvent(new Event('compass-prefs-change'));
  };

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] dark:bg-stone-950 text-stone-500 text-sm">
        Loading Compass...
      </div>
    );
  }

  const readiness = getReadinessScore();

  const stepComplete: Record<AppStep, boolean> = {
    1: Boolean(profile.name.trim() || profile.resumeText.trim() || profile.targetRoleId),
    2: Boolean(profile.targetRoleId),
    3: quizTaken,
    4:
      roadmap.length > 0 &&
      roadmap.every((w) => w.tasks.length > 0 && w.tasks.every((t) => t.isDone)),
    5: projects.some((p) => p.status === 'completed'),
    6: interviewHistory.length > 0,
    7: Object.keys(savedJobs || {}).length > 0,
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] dark:bg-stone-950 text-stone-900 dark:text-stone-100">
      {/* Top Navbar */}
      <header className="no-print sticky top-0 z-30 bg-[#FAF8F5]/95 dark:bg-stone-950/95 backdrop-blur border-b border-stone-200 dark:border-stone-800">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setStep(1)}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer shrink-0 text-left"
          >
            <Image
              src="/compass-logo.svg"
              alt="Compass logo"
              width={36}
              height={36}
              unoptimized
              className="w-9 h-9 rounded-xl shadow-xs shrink-0"
            />
            <div className="min-w-0">
              <span className="font-bold text-base tracking-tight text-stone-900 dark:text-stone-50 block leading-none">
                Compass
              </span>
              <span className="hidden md:block text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 whitespace-nowrap">
                {hinglish
                  ? 'Try karo → Target chuno → Prove karo'
                  : 'Try → Pick Target → Prove'}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {profile.targetRoleId && (
              <>
                <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-xs whitespace-nowrap">
                  <span className="text-stone-500 dark:text-stone-400">Readiness:</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {readiness}%
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPassportOpen(true)}
                  aria-label="Open Skill Passport"
                  className="min-h-[40px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-xs font-semibold text-emerald-900 dark:text-emerald-200 whitespace-nowrap cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Passport</span>
                  <span className="sm:hidden">{readiness}%</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Light mode' : 'Dark mode'}
              className="min-h-[40px] min-w-[40px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 cursor-pointer shrink-0"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-label="Save or sign in"
              title="Save / Sign In"
              className="min-h-[40px] min-w-[40px] sm:min-h-[36px] inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-xs font-semibold text-amber-900 dark:text-amber-200 whitespace-nowrap cursor-pointer shrink-0"
            >
              <User className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden sm:inline">Save / Sign In</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              title="Reset local progress"
              aria-label="Reset local progress"
              className="min-h-[40px] min-w-[40px] sm:min-h-[36px] inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium text-stone-700 dark:text-stone-200 whitespace-nowrap cursor-pointer shrink-0"
            >
              <RotateCcw className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>

        {/* Stepper (hidden native scrollbar + 40-44px mobile hit height + checkmarks) */}
        <nav
          aria-label="Career journey steps"
          className="max-w-6xl mx-auto px-3 sm:px-6 pb-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar"
        >
          {STEPS.map((st) => {
            const active = currentStep === st.id;
            const done = stepComplete[st.id];
            return (
              <button
                key={st.id}
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => setStep(st.id)}
                className={`min-h-[40px] sm:min-h-[34px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  active
                    ? 'bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 shadow-sm'
                    : done
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 hover:border-emerald-500'
                      : 'bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-400'
                }`}
              >
                <span className="hidden sm:inline">{st.label}</span>
                <span className="sm:hidden">{st.shortLabel}</span>
                {done && !active && (
                  <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-6 print:hidden">
        {currentStep === 1 && <Step1Onboarding />}
        {currentStep === 2 && <Step2TestDrive />}
        {currentStep === 3 && <Step3Assessment />}
        {currentStep === 4 && <Step4Roadmap />}
        {currentStep === 5 && <Step5Projects />}
        {currentStep === 6 && <Step6Interview />}
        {currentStep === 7 && <Step7Jobs />}

        <StepFooterNav currentStep={currentStep} onSelectStep={setStep} />
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-stone-200 dark:border-stone-800 bg-white/70 dark:bg-stone-900/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-stone-500 dark:text-stone-400">
          <div className="space-y-1">
            <p className="font-medium text-stone-700 dark:text-stone-300">
              Compass — Honest Career Readiness · MIT Licensed
            </p>
            <p className="text-[11px]">
              Scoring is deterministic: Claimed (20%) · Quiz / Explain-Back (60%) · Project-Backed (100%). Saved locally first; cloud sync is optional.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleTagline}
              className="px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-[11px] font-medium text-stone-700 dark:text-stone-200 cursor-pointer"
            >
              Tagline: {hinglish ? 'Hinglish' : 'English'}
            </button>
            <Link
              href="/privacy"
              className="hover:text-stone-900 dark:hover:text-stone-100 underline"
            >
              Privacy
            </Link>
            <a
              href="https://github.com/MohdShahnawaz7465/career-compass"
              target="_blank"
              rel="noreferrer"
              className="hover:text-stone-900 dark:hover:text-stone-100 underline"
            >
              GitHub Source
            </a>
            {profile.targetRoleId && (
              <button
                type="button"
                onClick={() => setPassportOpen(true)}
                className="hover:text-stone-900 dark:hover:text-stone-100 underline cursor-pointer"
              >
                Export Passport
              </button>
            )}
          </div>
        </div>
      </footer>

      <AccountModal open={accountOpen} onClose={() => setAccountOpen(false)} />
      <SkillPassportModal open={passportOpen} onClose={() => setPassportOpen(false)} />
      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset local progress?"
        message="This clears your current browser session (profile, quiz, roadmap, projects, and saved jobs). Cloud-synced accounts remain safely stored."
        confirmLabel="Reset Session"
        destructive
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetAll();
          setConfirmResetOpen(false);
          notify('Local session reset. Ready for a fresh start!', 'info');
        }}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <ToastProvider>
      <CompassShell />
    </ToastProvider>
  );
}
