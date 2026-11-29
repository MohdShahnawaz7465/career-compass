import type {
  RoadmapWeek,
  SkillProofLevel,
  SkillStatus,
} from '@/types/career';

export const PROOF_MULTIPLIER: Record<SkillProofLevel, number> = {
  none: 0,
  claimed: 0.2,
  quiz_verified: 0.6,
  project_backed: 1.0,
};

/**
 * Deterministic Role Readiness Score (0–100).
 * AI never invents this number — it is computed strictly from skill weights and proof tier.
 */
export function calculateReadinessScore(skills: SkillStatus[]): number {
  if (!skills.length) return 0;
  const totalWeight = skills.reduce((sum, s) => sum + s.weight, 0) || 100;
  const earned = skills.reduce(
    (sum, s) => sum + s.weight * PROOF_MULTIPLIER[s.proofLevel],
    0
  );
  return Math.round((earned / totalWeight) * 100);
}

/**
 * Roadmap Task Progress (0–100).
 * Strictly separate from Readiness Score: ticking tasks tracks effort, not verified proof.
 */
export function calculateProgressPercent(weeks: RoadmapWeek[]): number {
  const allTasks = weeks.flatMap((w) => w.tasks);
  if (!allTasks.length) return 0;
  const doneCount = allTasks.filter((t) => t.isDone).length;
  return Math.round((doneCount / allTasks.length) * 100);
}

export function formatProjectedEndDate(totalWeeks: number, fromDate = new Date()): string {
  const target = new Date(fromDate);
  target.setDate(target.getDate() + Math.max(1, totalWeeks) * 7);
  return target.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getNextBestStep(
  skills: SkillStatus[],
  weeks: RoadmapWeek[],
  quizTaken: boolean
): { title: string; reason: string; actionStep: 2 | 3 | 4 | 5 | 6 | 7 } {
  if (!skills.length) {
    return {
      title: 'Pick a target role',
      reason: 'Try a 10-minute Career Test Drive and lock your target role first.',
      actionStep: 2,
    };
  }
  if (!quizTaken) {
    return {
      title: 'Take the 10-question skill check',
      reason: 'Verify your claimed skills so we can build an honest skill gap radar.',
      actionStep: 3,
    };
  }
  const weakSkill = [...skills]
    .sort((a, b) => PROOF_MULTIPLIER[a.proofLevel] - PROOF_MULTIPLIER[b.proofLevel])
    .find((s) => s.proofLevel === 'none' || s.proofLevel === 'claimed');

  if (weakSkill) {
    return {
      title: `Close your "${weakSkill.skillName}" gap`,
      reason: `It carries ${weakSkill.weight}% of your role readiness and isn't verified yet.`,
      actionStep: 4,
    };
  }

  const nextTask = weeks.flatMap((w) => w.tasks).find((t) => !t.isDone);
  if (nextTask) {
    return {
      title: `Complete: ${nextTask.title}`,
      reason: 'Finish your next roadmap milestone, then back it with a project link.',
      actionStep: 4,
    };
  }

  return {
    title: 'Run a Mock Interview session',
    reason: 'Your core skills are verified — practice explaining your work under pressure.',
    actionStep: 6,
  };
}
