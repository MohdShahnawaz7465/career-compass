'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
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
  CalendarArrowDown,
  AlertTriangle,
  Mic,
  MicOff,
  Trash2,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';
import { formatProjectedEndDate, getNextBestStep } from '@/lib/scoring';
import { buildRoadmapIcs } from '@/lib/icsExport';
import { downloadTextFile } from '@/lib/passportExport';
import type { ExplainBackResult } from '@/types/career';
import StudyChart from './StudyChart';
import { useToast } from './ToastProvider';

const RoadmapFlowchart = dynamic(() => import('./RoadmapFlowchart'), {
  ssr: false,
  loading: () => (
    <div className="h-[340px] rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 animate-pulse" />
  ),
});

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
    updateStudyLog,
    deleteStudyLog,
    setStep,
    getReadinessScore,
    getProgressPercent,
  } = useCareerStore();
  const { notify } = useToast();

  const role = getRoleById(profile.targetRoleId);
  const [newHours, setNewHours] = useState(profile.weeklyHours);
  const [replanning, setReplanning] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [roadmapError, setRoadmapError] = useState('');
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);

  // Study Log inputs + inline edit state
  const [logWeek, setLogWeek] = useState('Week 1');
  const [logTopic, setLogTopic] = useState('');
  const [logHours, setLogHours] = useState(2);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editWeek, setEditWeek] = useState('');
  const [editTopic, setEditTopic] = useState('');
  const [editHours, setEditHours] = useState(2);

  // Concept Check: Teach It Back
  const [explainSkillId, setExplainSkillId] = useState(skills[0]?.skillId || '');
  const [explainText, setExplainText] = useState('');
  const [listening, setListening] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [explainError, setExplainError] = useState('');
  const [explainResult, setExplainResult] = useState<ExplainBackResult | null>(null);

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      notify('Voice input requires Chrome or Edge. Please type your explanation below.', 'error');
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
    recognition.onerror = () => {
      setListening(false);
      notify('Microphone capture stopped. Please try again or type your answer.', 'error');
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleExplainSubmit = async () => {
    const skillObj = skills.find((s) => s.skillId === explainSkillId) || skills[0];
    if (!skillObj || !explainText.trim()) return;
    setExplaining(true);
    setExplainError('');
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillName: skillObj.skillName,
          explanation: explainText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Could not evaluate your explanation right now.';
        setExplainError(msg);
        notify(msg, 'error');
        return;
      }
      setExplainResult(data as ExplainBackResult);
      if (data.understood) {
        markExplainBackPassed(skillObj.skillId);
        notify(`${skillObj.skillName} verified via Teach-It-Back!`, 'success');
      }
    } catch {
      const msg = 'Network error while checking your explanation. Please try again.';
      setExplainError(msg);
      notify(msg, 'error');
    } finally {
      setExplaining(false);
    }
  };

  if (!role) {
    return (
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-8 text-center space-y-3">
        <p className="text-stone-700 dark:text-stone-300 font-medium">
          Select a role and complete Step 3 first.
        </p>
        <button
          type="button"
          onClick={() => setStep(2)}
          className="min-h-[42px] px-4 rounded-xl bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-sm font-semibold cursor-pointer"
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
    setRoadmapError('');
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
      if (!res.ok) {
        const msg = data.error || 'Could not generate roadmap right now.';
        setRoadmapError(msg);
        notify(msg, 'error');
        return;
      }
      if (data.weeks) {
        setRoadmap(data.weeks, data.isFallback);
        notify('Generated fresh learning roadmap!', 'success');
      }
    } catch {
      const msg = 'Network error while generating your roadmap. Please try again.';
      setRoadmapError(msg);
      notify(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleReplan = async () => {
    setReplanning(true);
    setRoadmapError('');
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
      if (!res.ok) {
        const msg = data.error || 'Could not rebalance your roadmap right now.';
        setRoadmapError(msg);
        notify(msg, 'error');
        return;
      }
      if (data.weeks) {
        applyReplan(newHours, scaledWeeks, data.weeks, data.note, data.isFallback);
        notify(`Rebalanced to ${newHours}h/wk (${scaledWeeks} weeks).`, 'success');
      }
    } catch {
      const msg = 'Network error while rebalancing your roadmap. Please try again.';
      setRoadmapError(msg);
      notify(msg, 'error');
    } finally {
      setReplanning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Dashboard Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Effort Progress
            </div>
            <div className="text-3xl font-extrabold text-stone-900 dark:text-stone-50 mt-1">
              {progress}%
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
              Roadmap tasks ticked (effort only)
            </p>
          </div>
          <div className="w-16 h-16 rounded-full border-4 border-amber-400 flex items-center justify-center font-bold text-sm text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40">
            {progress}%
          </div>
        </div>

        <motion.div
          key={readiness}
          initial={{ scale: 0.96 }}
          animate={{ scale: 1 }}
          className="bg-stone-900 dark:bg-stone-800 text-white rounded-2xl p-5 shadow-sm flex items-center justify-between"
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

        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              Next Best Step
            </div>
            <div className="font-bold text-sm text-stone-900 dark:text-stone-100 mt-1">
              {nextStep.title}
            </div>
            <p className="text-xs text-stone-700 dark:text-stone-300 mt-1">{nextStep.reason}</p>
          </div>
          {nextStep.actionStep !== 4 && (
            <button
              type="button"
              onClick={() => setStep(nextStep.actionStep)}
              className="mt-2 self-start text-xs font-bold text-amber-900 dark:text-amber-300 underline cursor-pointer"
            >
              Go to Step {nextStep.actionStep} →
            </button>
          )}
        </div>
      </div>

      {/* Gaps Strip + Compact Link to Step 3 Sources (eliminates giant duplicate grid!) */}
      {weakRoleSkills.length > 0 && (
        <div className="bg-rose-50/70 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/70 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200 font-bold text-sm">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Skills You Need to Work On ({weakRoleSkills.length} gaps identified)
            </div>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-900 dark:text-rose-200 underline cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Open Full Resource Matrix in Step 3 →
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {weakRoleSkills.map((sk) => (
              <span
                key={sk.id}
                className="px-3 py-1 rounded-full bg-white dark:bg-stone-900 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-900 dark:text-rose-200"
              >
                {sk.name} ({sk.weight}% weight)
              </span>
            ))}
          </div>
          <details className="pt-1">
            <summary className="text-xs font-semibold text-stone-700 dark:text-stone-300 cursor-pointer hover:text-stone-900 dark:hover:text-stone-100">
              Quick peek: learning links for these {weakRoleSkills.length} skills
            </summary>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
              {weakRoleSkills.map((sk) => (
                <div
                  key={sk.id}
                  className="p-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-stone-900 space-y-1.5"
                >
                  <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                    {sk.name}
                  </div>
                  {sk.recommendedSources?.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between text-[11px] text-amber-800 dark:text-amber-300 hover:underline"
                    >
                      <span className="truncate pr-2">{src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ))}
                </div>
              ))}
            </div>
          </details>
        </div>
      )}

      {/* Personalised AI Roadmap + Busy-Week Re-Planner */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-stone-100 dark:border-stone-800 pb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Step 4 · Personalised AI Roadmap
            </span>
            <h3 className="font-bold text-xl text-stone-900 dark:text-stone-50 mt-0.5">
              {role.title} Learning Plan
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Projected finish: {formatProjectedEndDate(profile.targetWeeks)} ({profile.weeklyHours}h/wk)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {roadmapFallback && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 font-medium">
                Sample plan (Offline fallback)
              </span>
            )}
            {roadmap.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const ics = buildRoadmapIcs({ roleTitle: role.title, weeks: roadmap });
                  const slug = role.id.replace(/[^a-z0-9_-]/gi, '-');
                  downloadTextFile(`compass-roadmap-${slug}.ics`, ics, 'text/calendar;charset=utf-8');
                  notify('Downloaded .ics calendar — import into Google or Apple Calendar!', 'success');
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-xs font-semibold text-emerald-900 dark:text-emerald-200 cursor-pointer"
              >
                <CalendarArrowDown className="w-3.5 h-3.5" />
                Export .ics
              </button>
            )}
            <button
              type="button"
              onClick={handleGenerateInitial}
              disabled={generating}
              className="min-h-[38px] px-3 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-200 cursor-pointer disabled:opacity-50"
            >
              {generating ? 'Loading...' : 'See New AI Roadmap'}
            </button>
            <div className="flex items-center gap-2 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3 py-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-amber-600" />
              <span className="text-xs font-semibold text-stone-800 dark:text-stone-100 whitespace-nowrap">
                {newHours}h/wk
              </span>
              <input
                type="range"
                min={3}
                max={25}
                value={newHours}
                onChange={(e) => setNewHours(Number(e.target.value))}
                className="w-20 sm:w-24 accent-amber-600"
              />
              <button
                type="button"
                onClick={handleReplan}
                disabled={replanning}
                className="min-h-[30px] px-3 rounded-lg bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {replanning ? 'Re-balancing...' : 'Re-balance'}
              </button>
            </div>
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

        {replanComparison && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-amber-50/70 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-xs">
            <div>
              <span className="font-bold text-stone-500 dark:text-stone-400 uppercase">Before</span>
              <p className="text-stone-800 dark:text-stone-100 font-semibold mt-0.5">
                {replanComparison.previousHours} hrs/wk · {replanComparison.previousTotalWeeks} weeks
              </p>
              <p className="text-stone-600 dark:text-stone-400">
                Est. Finish: {replanComparison.previousEndDate}
              </p>
            </div>
            <div>
              <span className="font-bold text-emerald-700 dark:text-emerald-400 uppercase">
                After Re-Plan
              </span>
              <p className="text-stone-900 dark:text-stone-50 font-semibold mt-0.5">
                {replanComparison.newHours} hrs/wk · {replanComparison.newTotalWeeks} weeks
              </p>
              <p className="text-emerald-800 dark:text-emerald-300 font-medium">
                New Est. Finish: {replanComparison.newEndDate}
              </p>
            </div>
          </div>
        )}

        {roadmap.length === 0 ? (
          <div className="py-8 text-center space-y-3 bg-stone-50 dark:bg-stone-800/40 rounded-xl border border-dashed border-stone-300 dark:border-stone-700">
            <p className="text-sm text-stone-600 dark:text-stone-400">
              No roadmap generated yet for {role.title}.
            </p>
            {roadmap.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const ics = buildRoadmapIcs({ roleTitle: role.title, weeks: roadmap });
                  const slug = role.id.replace(/[^a-z0-9_-]/gi, '-');
                  downloadTextFile(`compass-roadmap-${slug}.ics`, ics, 'text/calendar;charset=utf-8');
                  notify('Downloaded .ics calendar — import into Google or Apple Calendar!', 'success');
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-xs font-semibold text-emerald-900 dark:text-emerald-200 cursor-pointer"
              >
                <CalendarArrowDown className="w-3.5 h-3.5" />
                Export .ics
              </button>
            )}
            <button
              type="button"
              onClick={handleGenerateInitial}
              disabled={generating}
              className="min-h-[42px] inline-flex items-center gap-2 px-5 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-amber-400 dark:text-stone-950" />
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
                      ? 'border-stone-900 dark:border-amber-500 bg-amber-50/50 dark:bg-amber-950/30 ring-2 ring-amber-300 dark:ring-amber-800'
                      : 'border-stone-200 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200">
                      {week.timelineLabel}
                    </span>
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      ~{week.estimatedHours}h
                    </span>
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                      {week.learningFocus}
                    </h4>
                    <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                      {week.suggestedActivity}
                    </p>
                  </div>
                  <div className="space-y-1.5 pt-1">
                    {week.tasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => toggleTask(week.weekNumber, task.id)}
                        className="w-full min-h-[32px] flex items-start gap-2 text-left text-xs text-stone-800 dark:text-stone-200 hover:text-stone-950 dark:hover:text-white cursor-pointer"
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

      {/* Personal Study Track Record + Weekly Chart + Edit/Delete */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <CalendarPlus className="w-4 h-4 text-amber-600" />
            Personal Study Track Record (Day &amp; Week Log)
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            Log sessions to visualize your weekly study consistency and total hours.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="text"
            value={logWeek}
            onChange={(e) => setLogWeek(e.target.value)}
            placeholder="Week 1"
            className="min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
          />
          <input
            type="text"
            value={logTopic}
            onChange={(e) => setLogTopic(e.target.value)}
            placeholder="What did you study today?"
            className="sm:col-span-2 min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
          />
          <button
            type="button"
            disabled={!logTopic.trim()}
            onClick={() => {
              addStudyLog(logWeek.trim() || 'Week 1', logTopic.trim(), logHours);
              setLogTopic('');
              notify(`Logged ${logHours}h study session!`, 'success');
            }}
            className="min-h-[40px] px-3 rounded-xl bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-xs font-semibold hover:bg-stone-800 dark:hover:bg-amber-400 disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 disabled:cursor-not-allowed cursor-pointer"
          >
            + Log ({logHours}h)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
          <span>Hours spent:</span>
          {[1, 2, 3, 4].map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setLogHours(h)}
              className={`min-h-[30px] px-3 rounded-full border text-xs cursor-pointer ${
                logHours === h
                  ? 'bg-amber-100 dark:bg-amber-900/60 border-amber-400 text-amber-900 dark:text-amber-100 font-bold'
                  : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700'
              }`}
            >
              {h}h
            </button>
          ))}
        </div>

        <div className="space-y-2 max-h-56 overflow-y-auto">
          {studyLogs.length === 0 ? (
            <p className="text-xs text-stone-400 italic">No study sessions logged yet.</p>
          ) : (
            studyLogs.map((entry) => {
              const isEditing = editingLogId === entry.id;
              return (
                <div
                  key={entry.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-xs"
                >
                  {isEditing ? (
                    <div className="flex-1 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editWeek}
                        onChange={(e) => setEditWeek(e.target.value)}
                        className="w-24 px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 text-xs"
                      />
                      <input
                        type="text"
                        value={editTopic}
                        onChange={(e) => setEditTopic(e.target.value)}
                        className="flex-1 min-w-[140px] px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 text-xs"
                      />
                      <input
                        type="number"
                        min={0.5}
                        max={16}
                        step={0.5}
                        value={editHours}
                        onChange={(e) => setEditHours(Number(e.target.value) || 1)}
                        className="w-16 px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 text-xs"
                      />
                      <button
                        type="button"
                        aria-label="Save study log edit"
                        onClick={() => {
                          updateStudyLog(entry.id, {
                            weekLabel: editWeek.trim() || entry.weekLabel,
                            topic: editTopic.trim() || entry.topic,
                            hours: Math.max(0.5, editHours),
                          });
                          setEditingLogId(null);
                          notify('Study log updated.', 'success');
                        }}
                        className="p-1.5 rounded-lg bg-emerald-700 text-white cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel study log edit"
                        onClick={() => setEditingLogId(null)}
                        className="p-1.5 rounded-lg border border-stone-300 dark:border-stone-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0">
                        <span className="font-bold text-amber-800 dark:text-amber-300">
                          {entry.date} · {entry.weekLabel}:{' '}
                        </span>
                        <span className="text-stone-800 dark:text-stone-200">{entry.topic}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-semibold text-stone-600 dark:text-stone-300">
                          {entry.hours}h
                        </span>
                        <button
                          type="button"
                          aria-label="Edit study log"
                          onClick={() => {
                            setEditingLogId(entry.id);
                            setEditWeek(entry.weekLabel);
                            setEditTopic(entry.topic);
                            setEditHours(entry.hours);
                          }}
                          className="p-1.5 rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-500 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete study log"
                          onClick={() => {
                            deleteStudyLog(entry.id);
                            notify('Study log removed.', 'info');
                          }}
                          className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/60 text-stone-500 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        <StudyChart logs={studyLogs} />
      </div>

      {/* Concept Check: Teach It Back */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              Concept Check: Teach It Back (Voice or Text)
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Explain a skill in 2–3 simple sentences — AI checks clarity and upgrades verified status.
            </p>
          </div>
          <button
            type="button"
            onClick={handleVoiceInput}
            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold cursor-pointer shrink-0 ${
              listening
                ? 'bg-rose-600 text-white'
                : 'bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-100'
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
            className="min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm h-fit"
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
            className="md:col-span-2 w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:bg-white dark:focus:bg-stone-800 text-sm"
          />
        </div>

        {explainError && (
          <div
            role="alert"
            className="px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium"
          >
            {explainError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleExplainSubmit}
            disabled={explaining || !explainText.trim()}
            className="min-h-[42px] px-4 rounded-xl bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-xs font-semibold hover:bg-stone-800 dark:hover:bg-amber-400 disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 disabled:cursor-not-allowed cursor-pointer"
          >
            {explaining ? 'Checking...' : 'Check My Concept'}
          </button>

          <button
            type="button"
            onClick={() => setStep(5)}
            className="min-h-[42px] inline-flex items-center gap-2 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer"
          >
            Continue to Practical Projects
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {explainResult && (
          <div
            className={`p-4 rounded-xl border text-xs space-y-2 ${
              explainResult.understood
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-stone-900 dark:text-stone-100">
                Score: {explainResult.score}/10{' '}
                {explainResult.understood
                  ? '✓ Concept Clear — Ready for Projects!'
                  : '· Needs Review — Re-learn this skill'}
              </span>
              {explainResult.isFallback && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200">
                  Sample plan
                </span>
              )}
            </div>
            <p className="text-stone-800 dark:text-stone-200">{explainResult.feedback}</p>
            <p className="text-amber-900 dark:text-amber-300 font-medium">
              Follow-up: {explainResult.followUpQuestion}
            </p>
            {!explainResult.understood && (
              <div className="pt-2 border-t border-amber-200 dark:border-amber-800 space-y-1.5">
                <div className="font-bold text-rose-800 dark:text-rose-300">
                  Recommended: Revise from these sources before moving to projects:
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
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-stone-900 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 font-semibold hover:bg-amber-100"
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
