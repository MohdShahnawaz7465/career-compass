'use client';

import { useState } from 'react';
import { User, X, LogIn, LogOut, CloudCheck } from 'lucide-react';
import { useCareerStore } from '@/store/useCareerStore';

const PROFILE_PREFIX = 'unsaid-student-profile:';

export default function AccountModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const store = useCareerStore();
  const [emailInput, setEmailInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  if (!open) return null;

  const activeEmail =
    typeof window !== 'undefined'
      ? localStorage.getItem('unsaid-active-email')
      : null;

  const getSerializableState = () => ({
    currentStep: store.currentStep,
    profile: store.profile,
    recommendations: store.recommendations,
    recommendationsFallback: store.recommendationsFallback,
    jdMatch: store.jdMatch,
    skills: store.skills,
    quizTaken: store.quizTaken,
    quizAnswers: store.quizAnswers,
    roadmap: store.roadmap,
    roadmapFallback: store.roadmapFallback,
    replanComparison: store.replanComparison,
    projects: store.projects,
    interviewHistory: store.interviewHistory,
    studyLogs: store.studyLogs,
  });

  const handleSignIn = async () => {
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail) return;
    setLoading(true);
    setStatusMsg('');

    try {
      // Save current active profile locally & to cloud before switching
      const currentSnapshot = getSerializableState();
      if (activeEmail) {
        localStorage.setItem(
          `${PROFILE_PREFIX}${activeEmail}`,
          JSON.stringify(currentSnapshot)
        );
        await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: activeEmail, state: currentSnapshot }),
        }).catch(() => {});
      }

      // Check Cloud (Supabase) first for the target email
      let restored = false;
      try {
        const res = await fetch(`/api/profile?email=${encodeURIComponent(cleanEmail)}`);
        const data = await res.json();
        if (data.state) {
          useCareerStore.setState(data.state);
          localStorage.setItem(`${PROFILE_PREFIX}${cleanEmail}`, JSON.stringify(data.state));
          setStatusMsg(`Welcome back, ${cleanEmail}! Progress loaded from cloud.`);
          restored = true;
        }
      } catch {
        // Fallback to localStorage below
      }

      if (!restored) {
        const localRaw = localStorage.getItem(`${PROFILE_PREFIX}${cleanEmail}`);
        if (localRaw) {
          useCareerStore.setState(JSON.parse(localRaw));
          setStatusMsg(`Welcome back, ${cleanEmail}! Progress loaded.`);
        } else {
          localStorage.setItem(`${PROFILE_PREFIX}${cleanEmail}`, JSON.stringify(currentSnapshot));
          await fetch('/api/profile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: cleanEmail, state: currentSnapshot }),
          }).catch(() => {});
          setStatusMsg(`Signed in as ${cleanEmail}. Your progress is now saved!`);
        }
      }

      localStorage.setItem('unsaid-active-email', cleanEmail);
      setEmailInput('');
    } finally {
      setLoading(false);
    }
  };

  const handleCloudSaveNow = async () => {
    if (!activeEmail) return;
    setLoading(true);
    try {
      const snapshot = getSerializableState();
      localStorage.setItem(`${PROFILE_PREFIX}${activeEmail}`, JSON.stringify(snapshot));
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: activeEmail, state: snapshot }),
      });
      const data = await res.json();
      setStatusMsg(
        data.saved
          ? `Synced to cloud for ${activeEmail}! Open on any laptop with this email.`
          : `Saved locally for ${activeEmail}.`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (activeEmail) {
      const snapshot = getSerializableState();
      localStorage.setItem(`${PROFILE_PREFIX}${activeEmail}`, JSON.stringify(snapshot));
      await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: activeEmail, state: snapshot }),
      }).catch(() => {});
      localStorage.removeItem('unsaid-active-email');
    }
    store.resetAll();
    setStatusMsg('Signed out cleanly. Sign in anytime to load your progress.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-amber-600" />
            <h3 className="font-bold text-base text-stone-900">
              Student Account & Cloud Sync
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-stone-100 text-stone-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-stone-800 space-y-1">
          <div>
            Active session:{' '}
            <strong className="text-stone-900">
              {activeEmail || 'Guest Session'}
            </strong>
          </div>
          <p className="text-[11px] text-stone-600">
            You stay signed in on this laptop until you click Sign Out. Sync to cloud to open on any other laptop with just your email.
          </p>
        </div>

        {activeEmail && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCloudSaveNow}
              disabled={loading}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <CloudCheck className="w-4 h-4" />
              {loading ? 'Syncing...' : 'Sync Progress to Cloud'}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold text-stone-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        )}

        <div className="space-y-2 pt-1 border-t border-stone-100">
          <label className="block text-xs font-semibold text-stone-700">
            {activeEmail ? 'Switch Student Email' : 'Sign In with Email'}
          </label>
          <div className="flex gap-2">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="e.g. aarav@college.edu"
              className="flex-1 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs"
            />
            <button
              type="button"
              onClick={handleSignIn}
              disabled={loading || !emailInput.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              {loading ? '...' : 'Sign In'}
            </button>
          </div>
        </div>

        {statusMsg && (
          <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
            {statusMsg}
          </p>
        )}
      </div>
    </div>
  );
}
