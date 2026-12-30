'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { RotateCcw, User } from 'lucide-react';
import { useCareerStore } from '@/store/useCareerStore';
import type { AppStep } from '@/types/career';
import AccountModal from '@/components/AccountModal';
import Step1Onboarding from '@/components/Step1Onboarding';
import Step2TestDrive from '@/components/Step2TestDrive';
import Step3Assessment from '@/components/Step3Assessment';
import Step4Roadmap from '@/components/Step4Roadmap';
import Step5Projects from '@/components/Step5Projects';
import Step6Interview from '@/components/Step6Interview';
import Step7Jobs from '@/components/Step7Jobs';

const STEPS: { id: AppStep; label: string }[] = [
  { id: 1, label: '1. Onboarding' },
  { id: 2, label: '2. Test Drive' },
  { id: 3, label: '3. Skill Check' },
  { id: 4, label: '4. Roadmap' },
  { id: 5, label: '5. Projects' },
  { id: 6, label: '6. Interview Coach' },
  { id: 7, label: '7. Jobs & Openings' },
];

export default function HomePage() {
  const { currentStep, setStep, resetAll, getReadinessScore, profile } =
    useCareerStore();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    if (mounted) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentStep, mounted]);

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-stone-500 text-sm">
        Loading Compass...
      </div>
    );
  }

  const readiness = getReadinessScore();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Image
              src="/compass-logo.svg"
              alt="Compass logo"
              width={36}
              height={36}
              unoptimized
              className="w-9 h-9 rounded-xl shadow-xs"
            />
            <div>
              <span className="font-bold text-base tracking-tight text-stone-900">
                Compass
              </span>
              <span className="hidden sm:inline text-xs text-stone-500 ml-2">
                Try karo → Target chuno → Prove karo
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {profile.targetRoleId && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-stone-200 text-xs">
                <span className="text-stone-500">Readiness:</span>
                <span className="font-bold text-emerald-700">{readiness}%</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-900 cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              Save / Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all local progress for this session? Cloud-synced accounts stay saved.')) {
                  resetAll();
                }
              }}
              title="Reset local progress"
              aria-label="Reset local progress"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-xs font-medium text-stone-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Stepper */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-3 flex items-center gap-2 overflow-x-auto">
          {STEPS.map((st) => {
            const active = currentStep === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStep(st.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-stone-900 text-white shadow-sm'
                    : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-400'
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {currentStep === 1 && <Step1Onboarding />}
        {currentStep === 2 && <Step2TestDrive />}
        {currentStep === 3 && <Step3Assessment />}
        {currentStep === 4 && <Step4Roadmap />}
        {currentStep === 5 && <Step5Projects />}
        {currentStep === 6 && <Step6Interview />}
        {currentStep === 7 && <Step7Jobs />}
      </main>

      <AccountModal open={accountOpen} onClose={() => setAccountOpen(false)} />
    </div>
  );
}
