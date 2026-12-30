'use client';

import { useState } from 'react';
import { Layers, RotateCw, CheckCircle2 } from 'lucide-react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';
import { buildReviewCards, getDueCards, type ReviewRating } from '@/lib/reviewQueue';
import InlineText from './InlineText';
import { useToast } from './ToastProvider';

export default function ReviewDeck() {
  const {
    profile,
    quizTaken,
    quizAnswers,
    interviewHistory,
    reviewProgress,
    gradeReviewCard,
  } = useCareerStore();
  const { notify } = useToast();

  const role = getRoleById(profile.targetRoleId);
  const [flipped, setFlipped] = useState(false);
  const [showAllMode, setShowAllMode] = useState(false);

  const allCards = buildReviewCards({
    role,
    quizTaken,
    quizAnswers,
    interviewHistory,
  });

  if (allCards.length === 0) return null;

  const dueCards = getDueCards(allCards, reviewProgress);
  const queue = showAllMode ? allCards : dueCards;
  const activeCard = queue[0] || null;
  const masteredCount = allCards.length - dueCards.length;

  const handleRate = (rating: ReviewRating) => {
    if (!activeCard) return;
    gradeReviewCard(activeCard.id, rating);
    setFlipped(false);
    const label =
      rating === 'again'
        ? 'Re-queued in 10 minutes.'
        : rating === 'good'
          ? 'Scheduled for review next cycle.'
          : 'Marked Easy — pushed further out!';
    notify(label, rating === 'again' ? 'info' : 'success');
  };

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-600" />
            Spaced-Repetition Review Queue
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            Auto-collected from missed quiz questions and interview missing keywords.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-semibold">
            {dueCards.length} due
          </span>
          <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-semibold">
            {masteredCount}/{allCards.length} reviewed
          </span>
        </div>
      </div>

      {!activeCard ? (
        <div className="p-6 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
          <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
          <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
            All caught up! Zero review cards due right now.
          </p>
          <button
            type="button"
            onClick={() => setShowAllMode(true)}
            className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 underline cursor-pointer"
          >
            Practice all {allCards.length} cards anyway
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="p-5 rounded-2xl border-2 border-stone-200 dark:border-stone-700 bg-[#FAF8F5] dark:bg-stone-950 min-h-[140px] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider">
              <span className={activeCard.kind === 'quiz' ? 'text-amber-700 dark:text-amber-400' : 'text-blue-700 dark:text-blue-400'}>
                {activeCard.kind === 'quiz' ? 'Quiz Miss' : 'Interview Keyword'} · {activeCard.skillOrTopic}
              </span>
              <span className="text-stone-400">
                {queue.length} left
              </span>
            </div>

            <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 leading-relaxed">
              <InlineText text={activeCard.front} />
            </div>

            {flipped ? (
              <div className="pt-3 border-t border-stone-200 dark:border-stone-800 text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                <InlineText text={activeCard.back} />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="self-start min-h-[38px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-xs font-semibold cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Reveal Answer
              </button>
            )}
          </div>

          {flipped && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleRate('again')}
                className="flex-1 min-h-[40px] rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 text-xs font-bold cursor-pointer hover:bg-rose-100"
              >
                Again (10m)
              </button>
              <button
                type="button"
                onClick={() => handleRate('good')}
                className="flex-1 min-h-[40px] rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-xs font-bold cursor-pointer hover:bg-amber-100"
              >
                Good (+1d+)
              </button>
              <button
                type="button"
                onClick={() => handleRate('easy')}
                className="flex-1 min-h-[40px] rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer hover:bg-emerald-800"
              >
                Easy (+3d+)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
