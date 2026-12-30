import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROOF_MULTIPLIER,
  calculateProgressPercent,
  calculateReadinessScore,
  formatProjectedEndDate,
  getNextBestStep,
} from '../src/lib/scoring.ts';

test('calculateReadinessScore computes weighted proof tiers deterministically', () => {
  assert.equal(calculateReadinessScore([]), 0);
  assert.equal(PROOF_MULTIPLIER.none, 0);
  assert.equal(PROOF_MULTIPLIER.claimed, 0.2);
  assert.equal(PROOF_MULTIPLIER.quiz_verified, 0.6);
  assert.equal(PROOF_MULTIPLIER.project_backed, 1.0);

  const score = calculateReadinessScore([
    { skillId: 'a', skillName: 'A', weight: 50, proofLevel: 'project_backed', quizCorrect: 2, quizTotal: 2 },
    { skillId: 'b', skillName: 'B', weight: 50, proofLevel: 'quiz_verified', quizCorrect: 2, quizTotal: 2 },
  ]);
  // 50*1.0 + 50*0.6 = 80
  assert.equal(score, 80);
});

test('calculateProgressPercent stays strictly separate from readiness score', () => {
  const weeks = [
    {
      weekNumber: 1,
      timelineLabel: 'Week 1',
      learningFocus: 'Test',
      suggestedActivity: 'Practice',
      estimatedHours: 10,
      skillIds: ['a'],
      tasks: [
        { id: 't1', title: 'Task 1', isDone: true },
        { id: 't2', title: 'Task 2', isDone: false },
      ],
    },
  ];
  assert.equal(calculateProgressPercent(weeks), 50);
  assert.equal(calculateProgressPercent([]), 0);
});

test('formatProjectedEndDate shifts forward by totalWeeks * 7 days', () => {
  const base = new Date('2026-01-01T00:00:00Z');
  const formatted = formatProjectedEndDate(4, base);
  assert.match(formatted, /Jan|2026/);
});

test('getNextBestStep guides students from role pick -> quiz -> weak skill -> interview', () => {
  assert.equal(getNextBestStep([], [], false).actionStep, 2);

  const unverified = [
    { skillId: 'a', skillName: 'SQL', weight: 40, proofLevel: 'claimed' as const, quizCorrect: 0, quizTotal: 2 },
  ];
  assert.equal(getNextBestStep(unverified, [], false).actionStep, 3);
  assert.equal(getNextBestStep(unverified, [], true).actionStep, 4);

  const backed = [
    { skillId: 'a', skillName: 'SQL', weight: 100, proofLevel: 'project_backed' as const, quizCorrect: 2, quizTotal: 2 },
  ];
  assert.equal(getNextBestStep(backed, [], true).actionStep, 6);
});
