import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { z } from 'zod';
import { getGeminiModel } from '@/lib/ai';
import { aiRateLimiter, getClientKey, sanitizeForPrompt } from '@/lib/security';
import { ProjectsRequestSchema } from '@/lib/validation';
import rolesData from '@/data/roles.json';
import type { RoleDefinition } from '@/types/career';

const ROLES = rolesData as RoleDefinition[];

const CustomProjectSchema = z.object({
  title: z.string(),
  level: z.enum(['Beginner', 'Intermediate', 'Capstone']),
  skillsTargeted: z.array(z.string()),
  stack: z.array(z.string()),
  description: z.string(),
  deliverables: z.array(z.string()),
});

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

  const parsed = ProjectsRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid project generation payload.' }, { status: 400 });
  }

  const { roleId, weakSkillIds, weakSkillNames, existingTitles } = parsed.data;
  const role = ROLES.find((r) => r.id === roleId) || ROLES[0];
  const validSkillIds = new Set(role.skills.map((s) => s.id));

  const targetIds = weakSkillIds.filter((id) => validSkillIds.has(id)).slice(0, 2);
  const resolvedTargetIds = targetIds.length ? targetIds : role.skills.slice(0, 2).map((s) => s.id);
  const targetNames = weakSkillNames.length
    ? weakSkillNames.map((n) => sanitizeForPrompt(n, 80)).filter(Boolean).slice(0, 2)
    : role.skills.slice(0, 2).map((s) => s.name);

  const topicSlug = encodeURIComponent(
    `${role.id}-${targetNames[0] || 'project'}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  );
  const fallbackRepoUrl = `https://github.com/topics/${topicSlug}`;
  const model = getGeminiModel();

  if (model) {
    try {
      const cleanTitles = existingTitles.map((t) => sanitizeForPrompt(t, 120)).filter(Boolean);
      const { object } = await generateObject({
        model,
        schema: CustomProjectSchema,
        prompt: `Suggest ONE unique, practical, real-world portfolio project for a student targeting ${role.title}.
Focus specifically on their weak skills: ${targetNames.join(', ')}.
Allowed skillsTargeted IDs (use ONLY these): ${[...validSkillIds].join(', ')}.
Do NOT repeat these existing projects: ${cleanTitles.join(', ') || 'None'}.
Keep description concise (2 sentences) and list 3 concrete deliverables.`,
      });

      // Strictly filter hallucinated skill IDs so Readiness Score upgrades always work
      const filteredSkillIds = object.skillsTargeted.filter((id) => validSkillIds.has(id));
      const finalSkillIds = filteredSkillIds.length ? filteredSkillIds : resolvedTargetIds;

      return NextResponse.json({
        project: {
          id: `custom-${Date.now()}`,
          ...object,
          skillsTargeted: finalSkillIds,
          referenceRepoUrl: fallbackRepoUrl,
          referenceRepoLabel: `Explore ${targetNames[0]} Repos on GitHub`,
          status: 'not_started',
        },
        isFallback: false,
      });
    } catch (err) {
      console.warn('[ai/projects] Falling back to tailored template:', err);
    }
  }

  return NextResponse.json({
    project: {
      id: `custom-${Date.now()}`,
      title: `${targetNames[0]} Mini-Lab & Case Implementation`,
      level: 'Intermediate',
      skillsTargeted: resolvedTargetIds,
      stack: [targetNames[0], role.title.split(' ')[0], 'GitHub'],
      description: `Build a focused, real-world mini-project specifically targeting ${targetNames.join(' & ')} for ${role.title} interviews.`,
      deliverables: [
        `Working ${targetNames[0]} module`,
        'Edge-case tests or validation',
        'Clean README with screenshots',
      ],
      referenceRepoUrl: fallbackRepoUrl,
      referenceRepoLabel: `Explore ${targetNames[0]} Repos on GitHub`,
      status: 'not_started',
    },
    isFallback: true,
  });
}
