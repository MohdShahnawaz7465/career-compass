'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  XCircle,
  BookOpen,
  ExternalLink,
  AlertTriangle,
  Target,
  Clock,
  RotateCcw,
  Play,
  Award,
  Keyboard,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';
import { PROOF_MULTIPLIER } from '@/lib/scoring';
import SkillPassportModal from './SkillPassportModal';
import ReviewDeck from './ReviewDeck';
import InlineText from './InlineText';
import { useToast } from './ToastProvider';

const SkillPassportGraph = dynamic(() => import('./SkillPassportGraph'), {
  ssr: false,
  loading: () => (
    <div className="h-[340px] rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 animate-pulse" />
  ),
});

export default function Step3Assessment() {
  const {
    profile,
    skills,
    quizTaken,
    quizAnswers,
    submitQuiz,
    retakeQuiz,
    setRoadmap,
    setStep,
    getReadinessScore,
  } = useCareerStore();
  const { notify } = useToast();

  const role = getRoleById(profile.targetRoleId);
  const [localAnswers, setLocalAnswers] = useState<Record<string, number>>(quizAnswers);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [quizStarted, setQuizStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(600); // 10 minutes
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [roadmapError, setRoadmapError] = useState('');
  const [passportOpen, setPassportOpen] = useState(false);

  const questions = role?.questionBank || [];
  const currentQ = questions[currentIndex];

  // Timer only runs after user explicitly starts the quiz
  useEffect(() => {
    if (!quizStarted || quizTaken || !role) return;
    if (secondsLeft <= 0) {
      submitQuiz(localAnswers);
      notify('Time is up — your answered questions were graded.', 'info');
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [quizStarted, quizTaken, role, secondsLeft, localAnswers, submitQuiz, notify]);

  // Keyboard shortcuts during active quiz (A-D / 1-4 / Left / Right)
  useEffect(() => {
    if (!quizStarted || quizTaken || !currentQ) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = ev.key.toLowerCase();
      const optionIndex =
        key === 'a' || key === '1'
          ? 0
          : key === 'b' || key === '2'
            ? 1
            : key === 'c' || key === '3'
              ? 2
              : key === 'd' || key === '4'
                ? 3
                : -1;
      if (optionIndex >= 0 && optionIndex < currentQ.options.length) {
        ev.preventDefault();
        setLocalAnswers((prev) => ({ ...prev, [currentQ.id]: optionIndex }));
      } else if (ev.key === 'ArrowRight' && currentIndex < questions.length - 1) {
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
      } else if (ev.key === 'ArrowLeft' && currentIndex > 0) {
        setCurrentIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quizStarted, quizTaken, currentQ, currentIndex, questions.length]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  if (!role) {
    return (
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-8 text-center space-y-3">
        <p className="text-stone-700 dark:text-stone-300 font-medium">
          Pick a target role first in Step 2.
        </p>
        <button
          type="button"
          onClick={() => setStep(2)}
          className="min-h-[42px] px-4 rounded-xl bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-sm font-semibold cursor-pointer"
        >
          Go to Career Test Drive
        </button>
      </div>
    );
  }

  const answeredCount = Object.keys(localAnswers).length;
  const readiness = getReadinessScore();

  const radarData = skills.map((s) => ({
    skill: s.skillName.split('&')[0].trim(),
    You: Math.round(PROOF_MULTIPLIER[s.proofLevel] * 100),
    Target: 100,
  }));

  const youHaveSkills = skills.filter(
    (s) => s.proofLevel === 'quiz_verified' || s.proofLevel === 'project_backed'
  );
  const gapSkills = skills.filter(
    (s) => s.proofLevel === 'none' || s.proofLevel === 'claimed'
  );
  const missingGaps = gapSkills.map((s) => s.skillName);

  const handleSelectOption = (qId: string, optIdx: number) => {
    setLocalAnswers((prev) => ({ ...prev, [qId]: optIdx }));
  };

  const handleRetake = () => {
    retakeQuiz();
    setLocalAnswers({});
    setCurrentIndex(0);
    setSecondsLeft(600);
    setQuizStarted(true);
    notify('Quiz reset — your roadmap and projects were kept safe.', 'info');
  };

  const handleGenerateRoadmap = async () => {
    setGeneratingRoadmap(true);
    setRoadmapError('');
    try {
      const res = await fetch('/api/ai/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          roleId: role.id,
          weeklyHours: profile.weeklyHours,
          targetWeeks: profile.targetWeeks,
          gaps: missingGaps,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Could not generate your roadmap right now.';
        setRoadmapError(msg);
        notify(msg, 'error');
        return;
      }
      if (data.weeks) {
        setRoadmap(data.weeks, data.isFallback);
        notify('Personalized roadmap ready!', 'success');
        setStep(4);
      }
    } catch {
      const msg = 'Network error while generating your roadmap. Please try again.';
      setRoadmapError(msg);
      notify(msg, 'error');
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 rounded-full">
            Step 3 · Skill Check &amp; Gap Report
          </span>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-50 mt-2">
            {role.title} — Honest Skill Diagnostics
          </h2>
          <p className="text-stone-600 dark:text-stone-400 text-sm mt-1">
            Claiming a skill gives 20% credit. Passing 2/2 questions upgrades it to{' '}
            <span className="font-semibold text-blue-700 dark:text-blue-400">
              Quiz-Verified (60%)
            </span>
            .
          </p>
        </div>

        <motion.div
          key={readiness}
          initial={{ scale: 0.92, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          className="px-5 py-3 rounded-2xl bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-center shrink-0"
        >
          <div className="text-[11px] uppercase tracking-wider text-amber-300 dark:text-stone-900 font-semibold">
            Verified Readiness
          </div>
          <div className="text-3xl font-extrabold">{readiness}%</div>
        </motion.div>
      </div>

      {/* Pre-Quiz Ready Screen (timer does not start prematurely!) */}
      {!quizTaken && !quizStarted && (
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-6 sm:p-8 shadow-sm max-w-2xl mx-auto text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-stone-900 dark:text-stone-50">
              Ready for your {questions.length}-question skill check?
            </h3>
            <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
              Tests {role.skills.length} core skills ({role.skills.map((s) => s.name).join(', ')}). Your 10-minute timer only starts when you click the button below.
            </p>
          </div>
          <div className="inline-flex flex-wrap items-center justify-center gap-3 text-xs text-stone-600 dark:text-stone-300">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-800">
              <Clock className="w-3.5 h-3.5" /> 10 minutes
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-800">
              <Keyboard className="w-3.5 h-3.5" /> Keys: A–D / 1–4 / Arrows
            </span>
          </div>
          <div>
            <button
              type="button"
              onClick={() => setQuizStarted(true)}
              className="min-h-[46px] inline-flex items-center gap-2 px-6 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-sm font-semibold shadow-sm cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Start Skill Check
            </button>
          </div>
        </div>
      )}

      {/* Focused 1-by-1 Diagnostic Quiz */}
      {!quizTaken && quizStarted && currentQ && (
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-8 shadow-sm max-w-3xl mx-auto space-y-6">
          {/* Progress Bar + Timer */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-stone-600 dark:text-stone-300">
              <span>
                Question {currentIndex + 1} of {questions.length}
              </span>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200">
                  Testing: {currentQ.skillName}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono font-bold ${
                    secondsLeft <= 60
                      ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200'
                      : 'bg-stone-900 dark:bg-stone-700 text-white'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  {mins}:{secs}
                </span>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
              <div
                className="h-full bg-stone-900 dark:bg-amber-500 transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Question Card (safe inline markdown rendering!) */}
          <motion.div
            key={currentQ.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <h3 className="text-lg font-bold text-stone-900 dark:text-stone-50 leading-snug">
              <InlineText text={currentQ.question} />
            </h3>

            <div className="space-y-2.5">
              {currentQ.options.map((opt, optIdx) => {
                const active = localAnswers[currentQ.id] === optIdx;
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => handleSelectOption(currentQ.id, optIdx)}
                    className={`min-h-[48px] w-full text-left px-4 py-3 rounded-xl border text-sm transition cursor-pointer flex items-center gap-3 ${
                      active
                        ? 'bg-stone-900 dark:bg-amber-500 border-stone-900 dark:border-amber-500 text-white dark:text-stone-950 font-medium shadow-sm'
                        : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 hover:border-stone-400 text-stone-800 dark:text-stone-100'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-amber-400 dark:bg-stone-950 text-stone-900 dark:text-amber-300'
                          : 'bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span className="flex-1">
                      <InlineText text={opt} />
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-100 dark:border-stone-800">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous
            </button>

            <div className="flex items-center gap-0.5" role="group" aria-label="Jump to question">
              {questions.map((q, idx) => {
                const answered = localAnswers[q.id] !== undefined;
                const current = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    aria-label={`Question ${idx + 1}${answered ? ' (answered)' : ' (unanswered)'}`}
                    aria-current={current ? 'true' : undefined}
                    onClick={() => setCurrentIndex(idx)}
                    className="p-2 cursor-pointer group"
                  >
                    <span
                      className={`block w-2.5 h-2.5 rounded-full transition ${
                        current
                          ? 'bg-stone-900 dark:bg-amber-400 scale-125'
                          : answered
                            ? 'bg-emerald-500'
                            : 'bg-stone-300 dark:bg-stone-600 group-hover:bg-stone-400'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-5 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold cursor-pointer"
              >
                Next Question
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={answeredCount < questions.length}
                onClick={() => {
                  submitQuiz(localAnswers);
                  notify('Skill check graded! Review your gaps below.', 'success');
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 disabled:cursor-not-allowed cursor-pointer"
              >
                Submit &amp; View Skill Gap ({answeredCount}/{questions.length})
              </button>
            )}
          </div>
          <p className="text-[11px] text-center text-stone-400 dark:text-stone-500">
            Shortcuts: press <kbd className="font-mono px-1 rounded border border-stone-300 dark:border-stone-700">A–D</kbd> or <kbd className="font-mono px-1 rounded border border-stone-300 dark:border-stone-700">1–4</kbd> to answer, arrow keys to move.
          </p>
        </div>
      )}

      {/* Full Skill Gap Report (After Submit) */}
      {quizTaken && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-stone-600 dark:text-stone-400">
              Completed diagnostic for <strong className="text-stone-900 dark:text-stone-100">{role.title}</strong>.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRetake}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-semibold text-stone-800 dark:text-stone-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retake Quiz
              </button>
              <button
                type="button"
                onClick={() => setPassportOpen(true)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-xs font-semibold text-emerald-900 dark:text-emerald-200 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                Export Skill Passport
              </button>
            </div>
          </div>

          {roadmapError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium"
            >
              {roadmapError}
            </div>
          )}

          {/* 3-Column Skill Gap Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                You Have (Verified)
              </div>
              {youHaveSkills.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-emerald-950 dark:text-emerald-100">
                  {youHaveSkills.map((s) => (
                    <li
                      key={s.skillId}
                      className="flex items-center justify-between bg-white/80 dark:bg-stone-900/70 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800"
                    >
                      <span className="font-semibold">{s.skillName}</span>
                      <span className="text-[11px] text-emerald-700 dark:text-emerald-300">
                        {s.quizCorrect}/{s.quizTotal} Quiz
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80">
                  No skills scored 2/2 yet — your roadmap will build your foundation cleanly.
                </p>
              )}
            </div>

            <div className="bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/70 rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Identified Skill Gaps
              </div>
              {gapSkills.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-rose-950 dark:text-rose-100">
                  {gapSkills.map((s) => (
                    <li
                      key={s.skillId}
                      className="flex items-center justify-between bg-white/80 dark:bg-stone-900/70 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800"
                    >
                      <span className="font-semibold">{s.skillName}</span>
                      <span className="text-[11px] text-rose-700 dark:text-rose-300">
                        {s.proofLevel === 'claimed' ? 'Claimed only' : 'Missing'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-rose-900 dark:text-rose-200">
                  Zero major gaps — focus on capstone projects!
                </p>
              )}
            </div>

            <div className="bg-amber-50/70 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-5 space-y-2.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold text-sm">
                  <Target className="w-4 h-4 text-amber-600" />
                  To Develop (Next Step)
                </div>
                <p className="text-xs text-stone-700 dark:text-stone-300 mt-2 leading-relaxed">
                  {gapSkills.length > 0
                    ? `Prioritize ${gapSkills
                        .slice(0, 2)
                        .map((s) => s.skillName)
                        .join(' and ')} first, then prove each with a GitHub project.`
                    : 'All core skills verified! Move to capstone projects & mock interviews.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateRoadmap}
                disabled={generatingRoadmap}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold cursor-pointer disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed mt-3"
              >
                <Sparkles className="w-4 h-4 text-amber-400 dark:text-stone-950" />
                {generatingRoadmap ? 'Generating AI Roadmap...' : 'Generate Clear AI Roadmap →'}
              </button>
            </div>
          </div>

          {/* Curated Learning Sources per Skill (single home — no longer duplicated in Step 4) */}
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
            <div>
              <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-600" />
                Best Recommended Learning Sources (By Skill)
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                Curated official docs, courses, and interactive practice for {role.title}.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {role.skills.map((sk) => {
                const status = skills.find((s) => s.skillId === sk.id);
                const isGap = !status || status.proofLevel === 'none' || status.proofLevel === 'claimed';
                return (
                  <div
                    key={sk.id}
                    className={`p-4 rounded-xl border space-y-2.5 ${
                      isGap
                        ? 'border-amber-200 dark:border-amber-800 bg-amber-50/30 dark:bg-amber-950/25'
                        : 'border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-stone-900 dark:text-stone-100">
                        {sk.name}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                          isGap
                            ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200'
                            : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200'
                        }`}
                      >
                        {isGap ? 'Priority Gap' : 'Verified'}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {sk.recommendedSources?.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 hover:border-amber-400 text-xs transition"
                        >
                          <span className="font-medium text-stone-800 dark:text-stone-200 truncate pr-2">
                            {src.title}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                            {src.tag}
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Radar Chart & React Flow Skill Passport */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm">
              <h3 className="font-semibold text-base text-stone-900 dark:text-stone-100 mb-2">
                Skill Radar: You vs. Target Role
              </h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#E7E5E4" />
                    <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: '#78716C' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar
                      name="Target"
                      dataKey="Target"
                      stroke="#A8A29E"
                      fill="#E7E5E4"
                      fillOpacity={0.35}
                    />
                    <Radar
                      name="You"
                      dataKey="You"
                      stroke="#D97706"
                      fill="#F59E0B"
                      fillOpacity={0.5}
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Live Skill Passport
                </h3>
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  Claimed → Quiz → Project
                </span>
              </div>
              <SkillPassportGraph
                roleTitle={role.title}
                skills={skills}
                readinessScore={readiness}
              />
            </div>
          </div>

          {/* Spaced-Repetition Review Deck for missed quiz questions */}
          <ReviewDeck />

          {/* Answer Review Accordion */}
          <details className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 shadow-sm">
            <summary className="font-semibold text-sm text-stone-900 dark:text-stone-100 cursor-pointer">
              Review All {questions.length} Quiz Answers &amp; Explanations
            </summary>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
              {questions.map((q, idx) => {
                const ok = localAnswers[q.id] === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="p-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/60 text-xs space-y-1"
                  >
                    <div className="flex items-start gap-1.5 font-semibold text-stone-900 dark:text-stone-100">
                      {ok ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <span>
                        Q{idx + 1}: <InlineText text={q.question} />
                      </span>
                    </div>
                    <p className="text-stone-600 dark:text-stone-300 pl-5 leading-relaxed">
                      <InlineText text={q.explanation} />
                    </p>
                  </div>
                );
              })}
            </div>
          </details>
        </>
      )}

      <SkillPassportModal open={passportOpen} onClose={() => setPassportOpen(false)} />
    </div>
  );
}
