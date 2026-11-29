'use client';

import { useState } from 'react';
import { MessageSquare, Send, RotateCcw, ArrowRight } from 'lucide-react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';
import type { InterviewFeedback } from '@/types/career';

export default function Step5Interview() {
  const {
    profile,
    skills,
    interviewHistory,
    addInterviewAttempt,
    setStep,
  } = useCareerStore();

  const role = getRoleById(profile.targetRoleId);
  const [question, setQuestion] = useState<string>('');
  const [questionFallback, setQuestionFallback] = useState(false);
  const [loadingQ, setLoadingQ] = useState(false);
  const [answer, setAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [latestFeedback, setLatestFeedback] = useState<InterviewFeedback | null>(null);

  if (!role) {
    return (
      <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-3">
        <p className="text-stone-700 font-medium">Pick a target role first.</p>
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

  const weakSkills = skills
    .filter((s) => s.proofLevel === 'none' || s.proofLevel === 'claimed')
    .map((s) => s.skillName);

  const handleGetQuestion = async () => {
    setLoadingQ(true);
    setLatestFeedback(null);
    setAnswer('');
    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'question',
          roleId: role.id,
          weakSkills,
        }),
      });
      const data = await res.json();
      setQuestion(data.question);
      setQuestionFallback(Boolean(data.isFallback));
    } finally {
      setLoadingQ(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!question || !answer.trim()) return;
    setEvaluating(true);
    try {
      const res = await fetch('/api/ai/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate',
          roleId: role.id,
          question,
          userAnswer: answer,
        }),
      });
      const data: InterviewFeedback = await res.json();
      setLatestFeedback(data);
      addInterviewAttempt({
        id: `${Date.now()}`,
        roleId: role.id,
        question,
        userAnswer: answer,
        feedback: data,
        createdAt: new Date().toLocaleTimeString(),
      });
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
            Step 6 · AI Mock Interview Coach
          </span>
          <h2 className="text-2xl font-bold text-stone-900 mt-2">
            Practice {role.title} Interviews
          </h2>
          <p className="text-stone-600 text-sm mt-1">
            Answer real role-specific questions and get instant scoring, missing keywords, and a model answer.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleGetQuestion}
            disabled={loadingQ}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" />
            {loadingQ ? 'Generating...' : question ? 'New Question' : 'Start Mock Question'}
          </button>
          <button
            type="button"
            onClick={() => setStep(7)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer"
          >
            Jobs & Openings
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Pure Mock Interview Arena */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-4">
        {!question ? (
          <div className="py-12 text-center space-y-3">
            <MessageSquare className="w-10 h-10 text-amber-600 mx-auto" />
            <p className="text-sm text-stone-600">
              Click <strong>Start Mock Question</strong> to practice an interview question tailored to your weak skills.
            </p>
          </div>
        ) : (
          <>
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-amber-800">
                  Interviewer Question
                </span>
                {questionFallback && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">
                    Sample plan
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-stone-900">{question}</p>
            </div>

            <textarea
              rows={4}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write your answer as you would explain it in an interview (3–5 clear sentences)..."
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-sm"
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSubmitAnswer}
                disabled={evaluating || !answer.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {evaluating ? 'Scoring Answer...' : 'Grade My Answer'}
              </button>
            </div>

            {latestFeedback && (
              <div className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold text-stone-900">
                    Score: {latestFeedback.score}/10
                  </span>
                  {latestFeedback.isFallback && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">
                      Sample plan
                    </span>
                  )}
                </div>
                <div>
                  <span className="font-bold text-emerald-800">What you did well:</span>
                  <ul className="list-disc list-inside text-stone-700 mt-1">
                    {latestFeedback.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <span className="font-bold text-amber-800">Missing keywords / angles:</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {latestFeedback.missingKeywords.map((kw, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-medium"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-stone-200">
                  <span className="font-bold text-stone-900">Model Answer: </span>
                  <span className="text-stone-700">{latestFeedback.modelAnswer}</span>
                </div>
              </div>
            )}
          </>
        )}

        {interviewHistory.length > 0 && (
          <div className="pt-3 border-t border-stone-100 space-y-2">
            <h4 className="text-xs font-bold uppercase text-stone-500">
              Recent Practice ({interviewHistory.length})
            </h4>
            {interviewHistory.slice(0, 4).map((att) => (
              <div
                key={att.id}
                className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-stone-50 border border-stone-200"
              >
                <span className="truncate max-w-[75%] text-stone-800">{att.question}</span>
                <span className="font-bold text-emerald-700">{att.feedback.score}/10</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
