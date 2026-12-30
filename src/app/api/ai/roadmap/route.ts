import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { z } from 'zod';
import { getGeminiModel } from '@/lib/ai';
import { aiRateLimiter, getClientKey, sanitizeForPrompt } from '@/lib/security';
import { RoadmapRequestSchema } from '@/lib/validation';
import rolesData from '@/data/roles.json';
import type { RoadmapWeek, RoleDefinition, RoleId } from '@/types/career';

const ROLES = rolesData as RoleDefinition[];

const RoadmapSchema = z.object({
  weeks: z.array(
    z.object({
      weekNumber: z.number(),
      timelineLabel: z.string(),
      learningFocus: z.string(),
      suggestedActivity: z.string(),
      estimatedHours: z.number(),
      skillIds: z.array(z.string()),
      tasks: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          isDone: z.boolean(),
        })
      ),
    })
  ),
  note: z.string(),
});

function buildFallbackRoadmap(
  roleId: RoleId,
  weeklyHours: number,
  targetWeeks: number,
  gaps: string[],
  existingWeeks: RoadmapWeek[] = []
): { weeks: RoadmapWeek[]; note: string } {
  const role = ROLES.find((r) => r.id === roleId) || ROLES[0];
  const phases = Math.min(Math.max(4, Math.round(targetWeeks / 2)), 8);
  const weeksPerPhase = Math.max(1, Math.round(targetWeeks / phases));

  const weeks: RoadmapWeek[] = Array.from({ length: phases }, (_, idx) => {
    const skill = role.skills[idx % role.skills.length];
    const startW = idx * weeksPerPhase + 1;
    const endW = Math.min(targetWeeks, (idx + 1) * weeksPerPhase);
    const label = startW === endW ? `Week ${startW}` : `Weeks ${startW}–${endW}`;
    const isGap = gaps.some((g) => g.toLowerCase().includes(skill.name.toLowerCase().split(' ')[0]));
    const prevWeek = existingWeeks[idx];

    return {
      weekNumber: idx + 1,
      timelineLabel: label,
      learningFocus: `${skill.name}${isGap ? ' (Priority Gap)' : ''}`,
      suggestedActivity: `Spend ${weeklyHours}h/wk practicing ${skill.description} and build a mini-artifact.`,
      estimatedHours: weeklyHours * weeksPerPhase,
      skillIds: [skill.id],
      tasks: [
        { id: `w${idx + 1}-t1`, title: `Core concepts: ${skill.name}`, isDone: Boolean(prevWeek?.tasks?.[0]?.isDone) },
        { id: `w${idx + 1}-t2`, title: `Hands-on exercise (${skill.description})`, isDone: Boolean(prevWeek?.tasks?.[1]?.isDone) },
        { id: `w${idx + 1}-t3`, title: `Explain-Back check on ${skill.name}`, isDone: Boolean(prevWeek?.tasks?.[2]?.isDone) },
      ],
    };
  });

  return {
    weeks,
    note: `Structured ${phases}-phase plan paced at ${weeklyHours} hrs/week.`,
  };
}

export async function POST(req: NextRequest) {
  const rate = aiRateLimiter.check(`ai:${getClientKey(req.headers)}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = RoadmapRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid roadmap request payload.' }, { status: 400 });
  }

  const { mode, roleId, weeklyHours, targetWeeks, gaps, existingWeeks } = parsed.data;
  const cleanGaps = gaps.map((g) => sanitizeForPrompt(g, 80)).filter(Boolean);
  const role = ROLES.find((r) => r.id === roleId) || ROLES[0];
  const validSkillIds = new Set(role.skills.map((s) => s.id));
  const adjustedWeeks = mode === 'replan' ? Math.max(4, Math.min(24, Math.round(targetWeeks))) : targetWeeks;
  const model = getGeminiModel();

  if (!model) {
    const fb = buildFallbackRoadmap(role.id, weeklyHours, adjustedWeeks, cleanGaps, existingWeeks);
    return NextResponse.json({ ...fb, isFallback: true });
  }

  try {
    const prompt =
      mode === 'replan'
        ? `You are a practical career mentor. The student changed their weekly availability to ${weeklyHours} hrs/week (total timeline: ${adjustedWeeks} weeks) for ${role.title}.
Preserve completed tasks where possible from: ${JSON.stringify(existingWeeks.slice(0, 4))}.
Priority skill gaps: ${cleanGaps.join(', ') || 'Core skills'}.
Allowed skillIds: ${[...validSkillIds].join(', ')}.
Create 4 to 6 milestone phases covering ${adjustedWeeks} weeks. Keep task titles short and actionable.`
        : `You are a practical career mentor. Create a personalised learning roadmap for a student targeting ${role.title}.
Available time: ${weeklyHours} hrs/week for ${adjustedWeeks} weeks.
Identified skill gaps: ${cleanGaps.join(', ') || role.skills.map((s) => s.name).join(', ')}.
Allowed skillIds: ${[...validSkillIds].join(', ')}.
Create 4 to 6 structured milestone phases (each with 3 concrete tasks, isDone: false). Keep mentor tone concise and human.`;

    const { object } = await generateObject({ model, schema: RoadmapSchema, prompt });
    return NextResponse.json({ weeks: object.weeks, note: object.note, isFallback: false });
  } catch (err) {
    console.warn('[ai/roadmap] Falling back to structured plan:', err);
    const fb = buildFallbackRoadmap(role.id, weeklyHours, adjustedWeeks, cleanGaps, existingWeeks);
    return NextResponse.json({ ...fb, isFallback: true });
  }
}
