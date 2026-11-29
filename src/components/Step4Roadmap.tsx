'use client';

import { useState } from 'react';
import {
  CalendarClock,
  CheckSquare,
  Square,
  ArrowRight,
  Sparkles,
  ExternalLink,
  Compass,
  BookOpen,
  CalendarPlus,
  AlertTriangle,
  Mic,
  MicOff,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';
import { formatProjectedEndDate, getNextBestStep } from '@/lib/scoring';
import type { ExplainBackResult } from '@/types/career';
import RoadmapFlowchart from './RoadmapFlowchart';

export default function Step4Roadmap() {
  const {
    profile,
    skills,
    quizTaken,
    roadmap,
    roadmapFallback,
    replanComparison,
    studyLogs,
    setRoadmap,
    toggleTask,
    applyReplan,
    markExplainBackPassed,
    addStudyLog,
    setStep,
    getReadinessScore,
    getProgressPercent,
  } = useCareerStore();

  const role = getRoleById(profile.targetRoleId);
  const [newHours, setNewHours] = useState(profile.weeklyHours);
  const [replanning, setReplanning] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);

  // Study Log inputs
  const [logWeek, setLogWeek] = useState('Week 1');
  const [logTopic, setLogTopic] = useState('');
  const [logHours, setLogHours] = useState(2);

  // Concept Check: Teach It Back
  const [explainSkillId, setExplainSkillId] = useState(skills[0]?.skillId || '');
  const [explainText, setExplainText] = useState('');
  const [listening, setListening] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [explainResult, setExplainResult] = useState<ExplainBackResult | null>(null);

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Voice input works best in Chrome/Edge. Please type your explanation below.');
      return;
    }
    const recognition = new (SpeechRec as new () => {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    })();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setExplainText((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleExplainSubmit = async () => {
    const skillObj = skills.find((s) => s.skillId === explainSkillId) || skills[0];
    if (!skillObj || !explainText.trim()) return;
    setExplaining(true);
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillName: skillObj.skillName,
          explanation: explainText,
        }),
      });
      const data: ExplainBackResult = await res.json();
      setExplainResult(data);
      if (data.understood) {
        markExplainBackPassed(skillObj.skillId);
      }
    } finally {
      setExplaining(false);
    }
  };

  if (!role) {
    return (
      <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-3">
        <p className="text-stone-700 font-medium">Select a role and complete Step 3 first.</p>
        <button
          type="button"
          onClick={() => setStep(2)}
          className="px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold cursor-pointer"
        >
          Go to Step 2
        </button>
      </div>
    );
  }

  const readiness = getReadinessScore();
  const progress = getProgressPercent();
  const nextStep = getNextBestStep(skills, roadmap, quizTaken);

  const weakRoleSkills = role.skills.filter((rs) => {
    const st = skills.find((s) => s.skillId === rs.id);
    return !st || st.proofLevel === 'none' || st.proofLevel === 'claimed';
  });

  const handleGenerateInitial = async () => {
    setGenerating(true);
    try {
      const gaps = weakRoleSkills.map((s) => s.name);
      const res = await fetch('/api/ai/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          roleId: role.id,
          weeklyHours: profile.weeklyHours,
          targetWeeks: profile.targetWeeks,
          gaps,
        }),
      });
      const data = await res.json();
      if (data.weeks) {
        setRoadmap(data.weeks, data.isFallback);
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleReplan = async () => {
    setReplanning(true);
    try {
      const ratio = profile.weeklyHours / Math.max(1, newHours);
      const scaledWeeks = Math.max(4, Math.min(24, Math.round(profile.targetWeeks * ratio)));
      const gaps = weakRoleSkills.map((s) => s.name);

      const res = await fetch('/api/ai/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'replan',
          roleId: role.id,
          weeklyHours: newHours,
          targetWeeks: scaledWeeks,
          gaps,
          existingWeeks: roadmap,
        }),
      });
      const data = await res.json();
      if (data.weeks) {
        applyReplan(newHours, scaledWeeks, data.weeks, data.note, data.isFallback);
      }
    } finally {
      setReplanning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Dashboard Strip: Effort vs Verified Readiness + Next Best Step */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Effort Progress
            </div>
            <div className="text-3xl font-extrabold text-stone-900 mt-1">{progress}%</div>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Roadmap tasks ticked (effort only)
            </p>
          </div>
          <div className="w-16 h-16 rounded-full border-4 border-amber-400 flex items-center justify-center font-bold text-sm text-amber-800 bg-amber-50">
            {progress}%
          </div>
        </div>

        <motion.div
          key={readiness}
          initial={{ scale: 0.96 }}
          animate={{ scale: 1 }}
          className="bg-stone-900 text-white rounded-2xl p-5 shadow-sm flex items-center justify-between"
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Verified Readiness
            </div>
            <div className="text-3xl font-extrabold mt-1">{readiness}%</div>
            <p className="text-[11px] text-stone-300 mt-0.5">
              Rises via Quiz, Concept Check, or GitHub Project
            </p>
          </div>
          <div className="w-16 h-16 rounded-full border-4 border-emerald-400 flex items-center justify-center font-bold text-sm text-emerald-300">
            {readiness}%
          </div>
        </motion.div>

        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              Next Best Step
            </div>
            <div className="font-bold text-sm text-stone-900 mt-1">{nextStep.title}</div>
            <p className="text-xs text-stone-700 mt-1">{nextStep.reason}</p>
          </div>
          {nextStep.actionStep !== 4 && (
            <button
              type="button"
              onClick={() => setStep(nextStep.actionStep)}
              className="mt-2 self-start text-xs font-bold text-amber-900 underline cursor-pointer"
            >
              Go to Step {nextStep.actionStep} →
            </button>
          )}
        </div>
      </div>

      {/* Where You Lack (Focus Areas Before Starting Roadmap) */}
      {weakRoleSkills.length > 0 && (
        <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-rose-900 font-bold text-sm">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            Skills You Need to Work On ({weakRoleSkills.length} gaps identified)
          </div>
          <div className="flex flex-wrap gap-2">
            {weakRoleSkills.map((sk) => (
              <span
                key={sk.id}
                className="px-3 py-1 rounded-full bg-white border border-rose-200 text-xs font-semibold text-rose-900"
              >
                {sk.name} ({sk.weight}% weight)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Personalised AI Roadmap + Busy-Week Re-Planner */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-stone-100 pb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              Step 4 · Personalised AI Roadmap
            </span>
            <h3 className="font-bold text-xl text-stone-900 mt-0.5">
              {role.title} Learning Plan
            </h3>
            <p className="text-xs text-stone-500">
              Projected finish: {formatProjectedEndDate(profile.targetWeeks)} ({profile.weeklyHours}h/wk)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {roadmapFallback && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-stone-200 text-stone-700 font-medium">
                Sample plan (Offline fallback)
              </span>
            )}
            <button
              type="button"
              onClick={handleGenerateInitial}
              disabled={generating}
              className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold text-stone-800 cursor-pointer disabled:opacity-50"
            >
              {generating ? 'Loading...' : 'See New AI Roadmap'}
            </button>
            <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-amber-600" />
              <span className="text-xs font-semibold text-stone-800">{newHours}h/wk</span>
              <input
                type="range"
                min={3}
                max={25}
                value={newHours}
                onChange={(e) => setNewHours(Number(e.target.value))}
                className="w-24 accent-amber-600"
              />
              <button
                type="button"
                onClick={handleReplan}
                disabled={replanning}
                className="px-3 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {replanning ? 'Re-balancing...' : 'Re-balance'}
              </button>
            </div>
          </div>
        </div>

        {replanComparison && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-xs">
            <div>
              <span className="font-bold text-stone-500 uppercase">Before</span>
              <p className="text-stone-800 font-semibold mt-0.5">
                {replanComparison.previousHours} hrs/wk · {replanComparison.previousTotalWeeks} weeks
              </p>
              <p className="text-stone-600">Est. Finish: {replanComparison.previousEndDate}</p>
            </div>
            <div>
              <span className="font-bold text-emerald-700 uppercase">After Re-Plan</span>
              <p className="text-stone-900 font-semibold mt-0.5">
                {replanComparison.newHours} hrs/wk · {replanComparison.newTotalWeeks} weeks
              </p>
              <p className="text-emerald-800 font-medium">
                New Est. Finish: {replanComparison.newEndDate}
              </p>
            </div>
          </div>
        )}

        {roadmap.length === 0 ? (
          <div className="py-8 text-center space-y-3 bg-stone-50 rounded-xl border border-dashed border-stone-300">
            <p className="text-sm text-stone-600">
              No roadmap generated yet for {role.title}.
            </p>
            <button
              type="button"
              onClick={handleGenerateInitial}
              disabled={generating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              {generating ? 'Generating AI Roadmap...' : 'Generate My AI Roadmap Now'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <RoadmapFlowchart
              weeks={roadmap}
              selectedWeek={selectedWeek}
              onSelectWeek={(wk) => setSelectedWeek(wk)}
              onToggleTask={toggleTask}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {roadmap.map((week) => (
                <div
                  key={week.weekNumber}
                  className={`p-4 rounded-xl border space-y-3 transition ${
                    selectedWeek === week.weekNumber
                      ? 'border-stone-900 bg-amber-50/50 ring-2 ring-amber-300'
                      : 'border-stone-200 bg-stone-50/60'
                  }`}
                >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                    {week.timelineLabel}
                  </span>
                  <span className="text-xs text-stone-500">~{week.estimatedHours}h</span>
                </div>
                <div>
                  <h4 className="font-bold text-sm text-stone-900">{week.learningFocus}</h4>
                  <p className="text-xs text-stone-600 mt-1">{week.suggestedActivity}</p>
                </div>
                <div className="space-y-1.5 pt-1">
                  {week.tasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => toggleTask(week.weekNumber, task.id)}
                      className="w-full flex items-start gap-2 text-left text-xs text-stone-800 hover:text-stone-950 cursor-pointer"
                    >
                      {task.isDone ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                      )}
                      <span className={task.isDone ? 'line-through text-stone-400' : ''}>
                        {task.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            </div>
          </div>
        )}
      </div>

      {/* Personal Study Track Record */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-base text-stone-900 flex items-center gap-2">
            <CalendarPlus className="w-4 h-4 text-amber-600" />
            Personal Study Track Record (Day & Week Log)
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            Log what you studied today so you have a clear record of every week&apos;s effort.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="text"
            value={logWeek}
            onChange={(e) => setLogWeek(e.target.value)}
            placeholder="Week 1"
            className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs"
          />
          <input
            type="text"
            value={logTopic}
            onChange={(e) => setLogTopic(e.target.value)}
            placeholder="What did you study today?"
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs"
          />
          <button
            type="button"
            disabled={!logTopic.trim()}
            onClick={() => {
              addStudyLog(logWeek || 'Week 1', logTopic.trim(), logHours);
              setLogTopic('');
            }}
            className="px-3 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
          >
            + Log ({logHours}h)
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-stone-600">
          <span>Hours spent:</span>
          {[1, 2, 3, 4].map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setLogHours(h)}
              className={`px-2.5 py-0.5 rounded-full border text-xs cursor-pointer ${
                logHours === h
                  ? 'bg-amber-100 border-amber-400 text-amber-900 font-bold'
                  : 'bg-white border-stone-200'
              }`}
            >
              {h}h
            </button>
          ))}
        </div>

        <div className="space-y-2 max-h-40 overflow-y-auto">
          {studyLogs.length === 0 ? (
            <p className="text-xs text-stone-400 italic">No study sessions logged yet.</p>
          ) : (
            studyLogs.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs"
              >
                <div>
                  <span className="font-bold text-amber-800">{entry.date} · {entry.weekLabel}: </span>
                  <span className="text-stone-800">{entry.topic}</span>
                </div>
                <span className="font-semibold text-stone-600 shrink-0 ml-2">{entry.hours}h</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Where to Learn Weak Skills (YouTube & Best Resources) */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-base text-stone-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-600" />
            Where to Learn Your Needed Skills (YouTube & Curated Resources)
          </h3>
          <p className="text-xs text-stone-600 mt-0.5">
            Trusted playlists, docs, and interactive guides matched to your skill gaps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(weakRoleSkills.length > 0 ? weakRoleSkills : role.skills).map((sk) => (
            <div key={sk.id} className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2">
              <div className="text-xs font-bold text-stone-900">{sk.name}</div>
              <div className="space-y-1.5">
                {sk.recommendedSources?.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-2 rounded-lg bg-white border border-stone-200 hover:border-amber-400 text-xs transition"
                  >
                    <span className="truncate pr-2 text-stone-800 font-medium">{src.title}</span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 shrink-0">
                      {src.tag}
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom: Concept Check: Teach It Back (Right after Learning!) */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-stone-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              Concept Check: Teach It Back (Voice or Text)
            </h3>
            <p className="text-xs text-stone-600 mt-0.5">
              Finished watching a tutorial above? Explain that skill in 2–3 simple sentences (like teaching a friend) — AI verifies if your concept is clear.
            </p>
          </div>
          <button
            type="button"
            onClick={handleVoiceInput}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer shrink-0 ${
              listening
                ? 'bg-rose-600 text-white'
                : 'bg-stone-100 hover:bg-stone-200 text-stone-800'
            }`}
          >
            {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {listening ? 'Listening...' : 'Speak'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={explainSkillId || skills[0]?.skillId || ''}
            onChange={(e) => setExplainSkillId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm h-fit"
          >
            {skills.map((s) => (
              <option key={s.skillId} value={s.skillId}>
                {s.skillName} ({s.proofLevel.replace('_', ' ')})
              </option>
            ))}
          </select>

          <textarea
            rows={2}
            value={explainText}
            onChange={(e) => setExplainText(e.target.value)}
            placeholder="Example: REST APIs let a frontend request JSON data from a backend using GET/POST routes..."
            className="md:col-span-2 w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleExplainSubmit}
            disabled={explaining || !explainText.trim()}
            className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
          >
            {explaining ? 'Checking...' : 'Check My Concept'}
          </button>

          <button
            type="button"
            onClick={() => setStep(5)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer"
          >
            Continue to Practical Projects
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {explainResult && (
          <div
            className={`p-4 rounded-xl border text-xs space-y-2 ${
              explainResult.understood
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-amber-50 border-amber-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-stone-900">
                Score: {explainResult.score}/10{' '}
                {explainResult.understood
                  ? '✓ Concept Clear — Ready for Projects!'
                  : '· Needs Review — Re-learn this skill'}
              </span>
              {explainResult.isFallback && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">
                  Sample plan
                </span>
              )}
            </div>
            <p className="text-stone-800">{explainResult.feedback}</p>
            <p className="text-amber-900 font-medium">
              Follow-up: {explainResult.followUpQuestion}
            </p>
            {!explainResult.understood && (
              <div className="pt-2 border-t border-amber-200 space-y-1.5">
                <div className="font-bold text-rose-800">
                  Recommended: Re-watch / revise from these sources before moving to projects:
                </div>
                <div className="flex flex-wrap gap-2">
                  {role.skills
                    .find((rs) => rs.id === (explainSkillId || skills[0]?.skillId))
                    ?.recommendedSources?.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100"
                      >
                        {src.title} <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
