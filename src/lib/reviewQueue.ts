import type {
  InterviewAttempt,
  ReviewCard,
  ReviewCardState,
  RoleDefinition,
} from '@/types/career';

export type ReviewRating = 'again' | 'good' | 'easy';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Pure SM-2-lite spaced-repetition scheduler.
 * - again: resets streak, re-queues in 10 minutes
 * - good: increments streak, doubles interval (1d -> 2d -> 4d -> 8d...)
 * - easy: increments streak, jumps faster (3d -> 6d -> 12d...)
 */
export function scheduleReviewCard(
  prev: ReviewCardState | undefined,
  rating: ReviewRating,
  nowMs = Date.now()
): ReviewCardState {
  if (rating === 'again') {
    return {
      intervalDays: 0,
      streak: 0,
      dueAt: nowMs + 10 * 60 * 1000,
    };
  }
  const prevStreak = prev?.streak ?? 0;
  const prevInterval = prev?.intervalDays ?? 0;
  if (rating === 'good') {
    const nextInterval = prevInterval < 1 ? 1 : Math.min(30, prevInterval * 2);
    return {
      intervalDays: nextInterval,
      streak: prevStreak + 1,
      dueAt: nowMs + nextInterval * DAY_MS,
    };
  }
  const nextInterval = prevInterval < 1 ? 3 : Math.min(60, prevInterval * 2 + 2);
  return {
    intervalDays: nextInterval,
    streak: prevStreak + 1,
    dueAt: nowMs + nextInterval * DAY_MS,
  };
}

/**
 * Builds deduplicated review flashcards automatically from:
 * 1) missed diagnostic quiz questions (Step 3)
 * 2) missing keywords flagged in mock interviews (Step 6)
 */
export function buildReviewCards(args: {
  role: RoleDefinition | undefined;
  quizTaken: boolean;
  quizAnswers: Record<string, number>;
  interviewHistory: InterviewAttempt[];
}): ReviewCard[] {
  const { role, quizTaken, quizAnswers, interviewHistory } = args;
  const cards: ReviewCard[] = [];
  const seen = new Set<string>();

  if (role && quizTaken) {
    for (const q of role.questionBank) {
      if (quizAnswers[q.id] !== q.correctIndex) {
        const id = `quiz:${q.id}`;
        if (seen.has(id)) continue;
        seen.add(id);
        cards.push({
          id,
          kind: 'quiz',
          skillOrTopic: q.skillName,
          front: q.question,
          back: `Answer: ${q.options[q.correctIndex]} — ${q.explanation}`,
        });
      }
    }
  }

  for (const att of interviewHistory) {
    if (role && att.roleId !== role.id) continue;
    for (const kw of att.feedback.missingKeywords || []) {
      const clean = kw.trim();
      if (!clean) continue;
      const id = `int:${clean.toLowerCase()}`;
      if (seen.has(id)) continue;
      seen.add(id);
      cards.push({
        id,
        kind: 'interview',
        skillOrTopic: 'Interview Gap',
        front: `How would you include "${clean}" when answering: ${att.question}`,
        back: att.feedback.modelAnswer,
      });
    }
  }

  return cards;
}

export function getDueCards(
  cards: ReviewCard[],
  progress: Record<string, ReviewCardState>,
  nowMs = Date.now()
): ReviewCard[] {
  return cards.filter((c) => {
    const st = progress[c.id];
    return !st || st.dueAt <= nowMs;
  });
}
