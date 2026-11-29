'use client';

import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { motion } from 'motion/react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';
import { PROOF_MULTIPLIER } from '@/lib/scoring';
import SkillPassportGraph from './SkillPassportGraph';

export default function Step3Assessment() {
  const {
    profile,
    skills,
    quizTaken,
    quizAnswers,
    submitQuiz,
    setRoadmap,
    setStep,
    getReadinessScore,
  } = useCareerStore();

  const role = getRoleById(profile.targetRoleId);
  const [localAnswers, setLocalAnswers] = useState<Record<string, number>>(quizAnswers);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(600); // 10 minutes = 600s
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);

  useEffect(() => {
    if (quizTaken || !role) return;
    if (secondsLeft <= 0) {
      submitQuiz(localAnswers);
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [quizTaken, role, secondsLeft, localAnswers, submitQuiz]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  if (!role) {
    return (
      <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-3">
        <p className="text-stone-700 font-medium">Pick a target role first in Step 2.</p>
        <button
          type="button"
          onClick={() => setStep(2)}
          className="px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold cursor-pointer"
        >
          Go to Career Test Drive
        </button>
      </div>
    );
  }

  const questions = role.questionBank;
  const currentQ = questions[currentIndex];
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

  const handleGenerateRoadmap = async () => {
    setGeneratingRoadmap(true);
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
      if (data.weeks) {
        setRoadmap(data.weeks, data.isFallback);
        setStep(4);
      }
    } finally {
      setGeneratingRoadmap(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-stone-200 rounded-2xl p-6 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
            Step 3 · Prove Karo (Skill Check & Gap Analysis)
          </span>
          <h2 className="text-2xl font-bold text-stone-900 mt-2">
            {role.title} — Skill Check & Honest Gap Report
          </h2>
          <p className="text-stone-600 text-sm mt-1">
            Claiming a skill gives 20% credit. Passing 2/2 questions upgrades it to{' '}
            <span className="font-semibold text-blue-700">Quiz-Verified (60%)</span>.
          </p>
        </div>

        <motion.div
          key={readiness}
          initial={{ scale: 0.92, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          className="px-5 py-3 rounded-2xl bg-stone-900 text-white text-center shrink-0"
        >
          <div className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
            Verified Readiness
          </div>
          <div className="text-3xl font-extrabold">{readiness}%</div>
        </motion.div>
      </div>

      {/* 1-by-1 Focused Diagnostic Quiz (Before Submit) */}
      {!quizTaken && currentQ && (
        <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-sm max-w-3xl mx-auto space-y-6">
          {/* Progress Bar + 10-Min Countdown Timer */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-600">
              <span>
                Question {currentIndex + 1} of {questions.length}
              </span>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                  Testing: {currentQ.skillName}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono font-bold ${
                    secondsLeft <= 60
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-stone-900 text-white'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  {mins}:{secs}
                </span>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
              <div
                className="h-full bg-stone-900 transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Question Card */}
          <motion.div
            key={currentQ.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <h3 className="text-lg font-bold text-stone-900 leading-snug">
              {currentQ.question}
            </h3>

            <div className="space-y-2.5">
              {currentQ.options.map((opt, optIdx) => {
                const active = localAnswers[currentQ.id] === optIdx;
                return (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => handleSelectOption(currentQ.id, optIdx)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm transition cursor-pointer flex items-center gap-3 ${
                      active
                        ? 'bg-stone-900 border-stone-900 text-white font-medium shadow-sm'
                        : 'bg-stone-50 border-stone-200 hover:border-stone-400 text-stone-800'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-amber-400 text-stone-900'
                          : 'bg-white border border-stone-300 text-stone-600'
                      }`}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-stone-100">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Previous
            </button>

            <div className="flex items-center gap-1.5">
              {questions.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-2.5 h-2.5 rounded-full transition cursor-pointer ${
                    idx === currentIndex
                      ? 'bg-stone-900 scale-125'
                      : localAnswers[q.id] !== undefined
                        ? 'bg-emerald-500'
                        : 'bg-stone-300'
                  }`}
                />
              ))}
            </div>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer"
              >
                Next Question
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={answeredCount < questions.length}
                onClick={() => submitQuiz(localAnswers)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Submit & View Skill Gap ({answeredCount}/{questions.length})
              </button>
            )}
          </div>
        </div>
      )}

      {/* Full Skill Gap Analysis + Sources + Visuals (After Submit) */}
      {quizTaken && (
        <>
          {/* 3-Column Skill Gap Summary (You Have | Identified Gap | To Develop) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                You Have (Verified)
              </div>
              {youHaveSkills.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-emerald-950">
                  {youHaveSkills.map((s) => (
                    <li key={s.skillId} className="flex items-center justify-between bg-white/80 px-3 py-1.5 rounded-lg border border-emerald-200">
                      <span className="font-semibold">{s.skillName}</span>
                      <span className="text-[11px] text-emerald-700">
                        {s.quizCorrect}/{s.quizTotal} Quiz
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-emerald-900/80">
                  No skills scored 2/2 yet — your roadmap will build your foundation cleanly.
                </p>
              )}
            </div>

            <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-rose-900 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Identified Skill Gaps
              </div>
              {gapSkills.length > 0 ? (
                <ul className="space-y-1.5 text-xs text-rose-950">
                  {gapSkills.map((s) => (
                    <li key={s.skillId} className="flex items-center justify-between bg-white/80 px-3 py-1.5 rounded-lg border border-rose-200">
                      <span className="font-semibold">{s.skillName}</span>
                      <span className="text-[11px] text-rose-700">
                        {s.proofLevel === 'claimed' ? 'Claimed only' : 'Missing'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-rose-900">Zero major gaps — focus on capstone projects!</p>
              )}
            </div>

            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-2.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                  <Target className="w-4 h-4 text-amber-600" />
                  To Develop (Next Step)
                </div>
                <p className="text-xs text-stone-700 mt-2 leading-relaxed">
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
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50 mt-3"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                {generatingRoadmap ? 'Generating AI Roadmap...' : 'Generate Clear AI Roadmap →'}
              </button>
            </div>
          </div>

          {/* Curated Best Learning Sources per Skill */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div>
              <h3 className="font-bold text-base text-stone-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-600" />
                Best Recommended Learning Sources (By Skill)
              </h3>
              <p className="text-xs text-stone-600 mt-0.5">
                Skip random tutorials — learn from battle-tested courses, docs, and sheets for {role.title}.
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
                      isGap ? 'border-amber-200 bg-amber-50/30' : 'border-stone-200 bg-stone-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-stone-900">{sk.name}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          isGap
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-emerald-100 text-emerald-800'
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
                          className="flex items-center justify-between p-2 rounded-lg bg-white border border-stone-200 hover:border-amber-400 text-xs transition"
                        >
                          <span className="font-medium text-stone-800 truncate pr-2">
                            {src.title}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 shrink-0">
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
            <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm">
              <h3 className="font-semibold text-base text-stone-900 mb-2">
                Skill Radar: You vs. Target Role
              </h3>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#E7E5E4" />
                    <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: '#44403C' }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar
                      name="Target"
                      dataKey="Target"
                      stroke="#D6D3D1"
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

            <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-base text-stone-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Live Skill Passport (React Flow)
                </h3>
                <span className="text-xs text-stone-500">Claimed → Quiz → Project</span>
              </div>
              <SkillPassportGraph
                roleTitle={role.title}
                skills={skills}
                readinessScore={readiness}
              />
            </div>
          </div>

          {/* Answer Review Accordion */}
          <details className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
            <summary className="font-semibold text-sm text-stone-900 cursor-pointer">
              Review All 10 Quiz Answers & Explanations
            </summary>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
              {questions.map((q, idx) => {
                const ok = localAnswers[q.id] === q.correctIndex;
                return (
                  <div key={q.id} className="p-3 rounded-xl border border-stone-200 bg-stone-50 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-stone-900">
                      {ok ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <span>Q{idx + 1}: {q.question}</span>
                    </div>
                    <p className="text-stone-600 pl-5">{q.explanation}</p>
                  </div>
                );
              })}
            </div>
          </details>
        </>
      )}
    </div>
  );
}
