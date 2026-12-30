import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReviewCards,
  getDueCards,
  scheduleReviewCard,
} from '../src/lib/reviewQueue.ts';
import rolesData from '../src/data/roles.json' with { type: 'json' };
import type { RoleDefinition } from '../src/types/career.ts';

const fullstack = (rolesData as RoleDefinition[]).find((r) => r.id === 'fullstack')!;

test('scheduleReviewCard updates intervals and streaks for again, good, and easy', () => {
  const now = 1_700_000_000_000;
  const again = scheduleReviewCard(undefined, 'again', now);
  assert.equal(again.streak, 0);
  assert.equal(again.intervalDays, 0);
  assert.ok(again.dueAt > now);

  const good1 = scheduleReviewCard(undefined, 'good', now);
  assert.equal(good1.streak, 1);
  assert.equal(good1.intervalDays, 1);

  const good2 = scheduleReviewCard(good1, 'good', now);
  assert.equal(good2.streak, 2);
  assert.equal(good2.intervalDays, 2);

  const easy = scheduleReviewCard(undefined, 'easy', now);
  assert.equal(easy.intervalDays, 3);
});

test('buildReviewCards collects missed quiz questions and deduplicates interview keywords', () => {
  const answers: Record<string, number> = {};
  fullstack.questionBank.forEach((q, idx) => {
    answers[q.id] = idx === 0 ? (q.correctIndex + 1) % 4 : q.correctIndex;
  });
  const cards = buildReviewCards({
    role: fullstack,
    quizTaken: true,
    quizAnswers: answers,
    interviewHistory: [
      {
        id: '1',
        roleId: 'fullstack',
        question: 'Explain caching',
        userAnswer: 'Save data',
        createdAt: '10:00',
        feedback: {
          score: 5,
          strengths: ['Direct'],
          missingKeywords: ['TTL', 'Cache invalidation', 'TTL'],
          modelAnswer: 'Use Redis with TTL and explicit invalidation.',
        },
      },
    ],
  });
  // 1 missed quiz + 2 unique interview keywords = 3
  assert.equal(cards.length, 3);
  const future = Date.now() + 10 * 24 * 60 * 60 * 1000;
  const progress = {
    [cards[0].id]: { intervalDays: 3, streak: 1, dueAt: future },
  };
  assert.equal(getDueCards(cards, progress).length, 2);
});
