'use client';

import { useState } from 'react';
import { User, X, LogIn, LogOut, CloudCheck, Lock } from 'lucide-react';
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
  const [pinInput, setPinInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [isError, setIsError] = useState(false);

  if (!open) return null;

  const activeEmail =
    typeof window !== 'undefined' ? localStorage.getItem('unsaid-active-email') : null;
  const activePin =
    typeof window !== 'undefined' ? localStorage.getItem('unsaid-active-pin') : null;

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
    const cleanPin = pinInput.trim();
    if (!cleanEmail || cleanPin.length < 4) {
      setIsError(true);
      setStatusMsg('Enter a valid email and at least a 4-digit PIN.');
      return;
    }

    setLoading(true);
    setStatusMsg('');
    setIsError(false);

    try {
      const currentSnapshot = getSerializableState();
      if (activeEmail && activePin) {
        localStorage.setItem(`${PROFILE_PREFIX}${activeEmail}`, JSON.stringify(currentSnapshot));
        await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: activeEmail, pin: activePin, state: currentSnapshot }),
        }).catch(() => {});
      }

      let restored = false;
      try {
        const res = await fetch(
          `/api/profile?email=${encodeURIComponent(cleanEmail)}&pin=${encodeURIComponent(cleanPin)}`
        );
        const data = await res.json();
        if (res.status === 401) {
          setIsError(true);
          setStatusMsg(data.error || 'Incorrect PIN for this email.');
          return;
        }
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
            body: JSON.stringify({ email: cleanEmail, pin: cleanPin, state: currentSnapshot }),
          }).catch(() => {});
          setStatusMsg(`PIN-protected account created & saved for ${cleanEmail}!`);
        }
      }

      localStorage.setItem('unsaid-active-email', cleanEmail);
      localStorage.setItem('unsaid-active-pin', cleanPin);
      setEmailInput('');
      setPinInput('');
    } finally {
      setLoading(false);
    }
  };

  const handleCloudSaveNow = async () => {
    if (!activeEmail || !activePin) {
      setIsError(true);
      setStatusMsg('Please sign in with your Email + PIN first.');
      return;
    }
    setLoading(true);
    setIsError(false);
    try {
      const snapshot = getSerializableState();
      localStorage.setItem(`${PROFILE_PREFIX}${activeEmail}`, JSON.stringify(snapshot));
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: activeEmail, pin: activePin, state: snapshot }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setIsError(true);
        setStatusMsg(data.error || 'Incorrect PIN.');
        return;
      }
      setStatusMsg(
        data.saved
          ? `Synced to cloud for ${activeEmail}! Open on any laptop with your Email + PIN.`
          : `Saved locally for ${activeEmail}.`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (activeEmail && activePin) {
      const snapshot = getSerializableState();
      localStorage.setItem(`${PROFILE_PREFIX}${activeEmail}`, JSON.stringify(snapshot));
      await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: activeEmail, pin: activePin, state: snapshot }),
      }).catch(() => {});
      localStorage.removeItem('unsaid-active-email');
      localStorage.removeItem('unsaid-active-pin');
    }
    store.resetAll();
    setIsError(false);
    setStatusMsg('Signed out cleanly. Sign in anytime with your Email + PIN.');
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
          <div className="flex items-center justify-between">
            <span>
              Active session:{' '}
              <strong className="text-stone-900">{activeEmail || 'Guest Session'}</strong>
            </span>
            {activeEmail && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                <Lock className="w-2.5 h-2.5" /> PIN Protected
              </span>
            )}
          </div>
          <p className="text-[11px] text-stone-600">
            Your progress is protected by a personal 4-digit PIN (SHA-256 hashed on server) so nobody else can view or edit your data.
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

        <div className="space-y-2.5 pt-1 border-t border-stone-100">
          <label className="block text-xs font-semibold text-stone-700">
            {activeEmail ? 'Switch Student Account' : 'Sign In / Create PIN-Protected Account'}
          </label>
          <div className="flex gap-2">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="e.g. aarav@college.edu"
              className="flex-1 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs"
            />
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="4+ digit PIN"
              maxLength={12}
              className="w-28 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={handleSignIn}
            disabled={loading || !emailInput.trim() || pinInput.trim().length < 4}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            {loading ? 'Verifying...' : 'Sign In / Save Account'}
          </button>
        </div>

        {statusMsg && (
          <p
            className={`text-xs font-medium rounded-xl px-3 py-2 border ${
              isError
                ? 'text-rose-800 bg-rose-50 border-rose-200'
                : 'text-emerald-800 bg-emerald-50 border-emerald-200'
            }`}
          >
            {statusMsg}
          </p>
        )}
      </div>
    </div>
  );
}
