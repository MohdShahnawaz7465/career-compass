'use client';

import { useState } from 'react';
import {
  MessageSquare,
  Send,
  RotateCcw,
  ArrowRight,
  Mic,
  MicOff,
  BookOpen,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';
import type { InterviewDifficulty, InterviewFeedback } from '@/types/career';
import ReviewDeck from './ReviewDeck';
import { useToast } from './ToastProvider';

const DIFFICULTIES: { id: InterviewDifficulty; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];

export default function Step6Interview() {
  const {
    profile,
    skills,
    interviewHistory,
    addInterviewAttempt,
    setStep,
  } = useCareerStore();
  const { notify } = useToast();

  const role = getRoleById(profile.targetRoleId);
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>('medium');
  const [question, setQuestion] = useState<string>('');
  const [questionFallback, setQuestionFallback] = useState(false);
  const [loadingQ, setLoadingQ] = useState(false);
  const [answer, setAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [listening, setListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [latestFeedback, setLatestFeedback] = useState<InterviewFeedback | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!role) {
    return (
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-8 text-center space-y-3">
        <p className="text-stone-700 dark:text-stone-300 font-medium">
          Pick a target role first.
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

  const weakSkills = skills
    .filter((s) => s.proofLevel === 'none' || s.proofLevel === 'claimed')
    .map((s) => s.skillName);

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      notify('Voice input requires Chrome or Edge. Please type your answer below.', 'error');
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
      setAnswer((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => {
      setListening(false);
      notify('Microphone capture stopped. Try again or type your answer.', 'error');
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleGetQuestion = async () => {
    setLoadingQ(true);
    setErrorMsg('');
    setLatestFeedback(null);
    setAnswer('');
    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'question',
          roleId: role.id,
          difficulty,
          weakSkills,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Could not generate a question right now.';
        setErrorMsg(msg);
        notify(msg, 'error');
        return;
      }
      setQuestion(data.question);
      setQuestionFallback(Boolean(data.isFallback));
    } catch {
      const msg = 'Network error while fetching a question. Please try again.';
      setErrorMsg(msg);
      notify(msg, 'error');
    } finally {
      setLoadingQ(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!question || !answer.trim()) return;
    setEvaluating(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate',
          roleId: role.id,
          difficulty,
          question,
          userAnswer: answer,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Could not evaluate your answer right now.';
        setErrorMsg(msg);
        notify(msg, 'error');
        return;
      }
      const feedback = data as InterviewFeedback;
      setLatestFeedback(feedback);
      const id = `${Date.now()}`;
      addInterviewAttempt({
        id,
        roleId: role.id,
        question,
        userAnswer: answer,
        difficulty,
        feedback,
        createdAt: new Date().toLocaleTimeString(),
      });
      notify(`Answer graded: ${feedback.score}/10`, 'success');
    } catch {
      const msg = 'Network error while grading your answer. Please try again.';
      setErrorMsg(msg);
      notify(msg, 'error');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 rounded-full">
            Step 6 · AI Mock Interview Coach
          </span>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-50 mt-2">
            Practice {role.title} Interviews
          </h2>
          <p className="text-stone-600 dark:text-stone-400 text-sm mt-1">
            Type or speak your answer, pick difficulty, and review missing keywords alongside a model answer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="inline-flex rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 p-1"
            role="group"
            aria-label="Interview difficulty"
          >
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDifficulty(d.id)}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  difficulty === d.id
                    ? 'bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 shadow-xs'
                    : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleGetQuestion}
            disabled={loadingQ}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" />
            {loadingQ ? 'Generating...' : question ? 'New Question' : 'Start Mock Question'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium"
        >
          {errorMsg}
        </div>
      )}

      {/* Mock Interview Arena */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        {!question ? (
          <div className="py-12 text-center space-y-3">
            <MessageSquare className="w-10 h-10 text-amber-600 mx-auto" />
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Choose a difficulty level and click <strong>Start Mock Question</strong> to practice tailored questions.
            </p>
          </div>
        ) : (
          <>
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-amber-800 dark:text-amber-300">
                  Interviewer Question · {difficulty}
                </span>
                {questionFallback && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200">
                    Offline sample
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-stone-900 dark:text-stone-50">{question}</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="interview-answer" className="text-xs font-semibold text-stone-600 dark:text-stone-400">
                  Your Answer (3–5 clear sentences)
                </label>
                <button
                  type="button"
                  onClick={handleVoiceInput}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                    listening
                      ? 'bg-rose-600 text-white'
                      : 'bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-100'
                  }`}
                >
                  {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {listening ? 'Listening...' : 'Speak Answer'}
                </button>
              </div>
              <textarea
                id="interview-answer"
                rows={4}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Write or speak your answer as you would explain it in an interview..."
                className="w-full px-4 py-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 focus:bg-white dark:focus:bg-stone-800 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleSubmitAnswer}
                disabled={evaluating || !answer.trim()}
                className="min-h-[42px] inline-flex items-center gap-2 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 disabled:cursor-not-allowed cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {evaluating ? 'Scoring Answer...' : 'Grade My Answer'}
              </button>
              <button
                type="button"
                onClick={() => setStep(7)}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-100 text-xs font-semibold text-stone-800 dark:text-stone-100 cursor-pointer"
              >
                Continue to Jobs &amp; Outreach
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {latestFeedback && (
              <div className="p-4 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/60 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold text-stone-900 dark:text-stone-50">
                    Score: {latestFeedback.score}/10
                  </span>
                  {latestFeedback.isFallback && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200">
                      Offline sample
                    </span>
                  )}
                </div>
                <div>
                  <span className="font-bold text-emerald-800 dark:text-emerald-300">
                    What you did well:
                  </span>
                  <ul className="list-disc list-inside text-stone-700 dark:text-stone-300 mt-1">
                    {latestFeedback.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <span className="font-bold text-amber-800 dark:text-amber-300">
                    Missing keywords / angles:
                  </span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {latestFeedback.missingKeywords.map((kw, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-medium"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700">
                  <span className="font-bold text-stone-900 dark:text-stone-100">
                    Model Answer:{' '}
                  </span>
                  <span className="text-stone-700 dark:text-stone-300">
                    {latestFeedback.modelAnswer}
                  </span>
                </div>
              </div>
            )}
          </>
        )}

        {/* Expandable Recent Practice History */}
        {interviewHistory.length > 0 && (
          <div className="pt-4 border-t border-stone-100 dark:border-stone-800 space-y-2">
            <h4 className="text-xs font-bold uppercase text-stone-500 dark:text-stone-400">
              Recent Practice ({interviewHistory.length}) — click to expand
            </h4>
            {interviewHistory.slice(0, 6).map((att) => {
              const isOpen = expandedId === att.id;
              return (
                <div
                  key={att.id}
                  className="rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : att.id)}
                    className="w-full min-h-[42px] px-3 py-2 flex items-center justify-between gap-2 text-xs text-left cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-800"
                  >
                    <span className="truncate font-medium text-stone-800 dark:text-stone-200">
                      {att.question}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {att.difficulty && (
                        <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200">
                          {att.difficulty}
                        </span>
                      )}
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        {att.feedback.score}/10
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-stone-400" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
                      )}
                    </div>
                  </button>
                  {isOpen && (
                    <div className="px-3 pb-3 pt-1 border-t border-stone-200 dark:border-stone-700 text-xs space-y-2 bg-white dark:bg-stone-900/60">
                      <div>
                        <span className="font-semibold text-stone-600 dark:text-stone-400">
                          Your answer:{' '}
                        </span>
                        <span className="text-stone-800 dark:text-stone-200">{att.userAnswer}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-amber-800 dark:text-amber-300">
                          Missing:{' '}
                        </span>
                        <span className="text-stone-700 dark:text-stone-300">
                          {att.feedback.missingKeywords.join(', ')}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                          Model answer:{' '}
                        </span>
                        <span className="text-stone-700 dark:text-stone-300">
                          {att.feedback.modelAnswer}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Spaced-Repetition Review Queue (quiz misses + interview missing keywords) */}
      <ReviewDeck />

      {/* Previously unused role.interviewResources — now rendered cleanly! */}
      {role.interviewResources?.length > 0 && (
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
          <div>
            <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-600" />
              Curated Interview Guides &amp; Cheat Sheets
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              High-signal prep resources for {role.title} interviews.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {role.interviewResources.map((res) => (
              <a
                key={res.url}
                href={res.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-2 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50 hover:border-amber-400 transition text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {res.title}
                  </div>
                  <div className="text-[11px] text-amber-700 dark:text-amber-400 font-medium mt-0.5">
                    {res.type}
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-stone-400 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
