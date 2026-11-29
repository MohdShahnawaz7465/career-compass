import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { z } from 'zod';
import { getGeminiModel } from '@/lib/ai';
import rolesData from '@/data/roles.json';
import type { RoleDefinition, RoleId } from '@/types/career';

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
  try {
    const {
      roleId = 'fullstack',
      weakSkillIds = [],
      weakSkillNames = [],
      existingTitles = [],
    } = (await req.json()) as {
      roleId: RoleId;
      weakSkillIds: string[];
      weakSkillNames: string[];
      existingTitles: string[];
    };

    const role = ROLES.find((r) => r.id === roleId) || ROLES[0];
    const targetIds = weakSkillIds.length
      ? weakSkillIds.slice(0, 2)
      : role.skills.slice(0, 2).map((s) => s.id);
    const targetNames = weakSkillNames.length
      ? weakSkillNames.slice(0, 2)
      : role.skills.slice(0, 2).map((s) => s.name);

    const model = getGeminiModel();
    const topicSlug = encodeURIComponent(
      `${role.id}-${targetNames[0] || 'project'}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    );
    const fallbackRepoUrl = `https://github.com/topics/${topicSlug}`;

    if (model) {
      try {
        const { object } = await generateObject({
          model,
          schema: CustomProjectSchema,
          prompt: `Suggest ONE unique, practical, real-world portfolio project for a student targeting ${role.title}.
Focus specifically on their weak skills: ${targetNames.join(', ')}.
Allowed skillsTargeted IDs: ${role.skills.map((s) => s.id).join(', ')}.
Do NOT repeat these existing projects: ${existingTitles.join(', ')}.
Keep description concise (2 sentences) and list 3 concrete deliverables.`,
        });

        return NextResponse.json({
          project: {
            id: `custom-${Date.now()}`,
            ...object,
            referenceRepoUrl: fallbackRepoUrl,
            referenceRepoLabel: `Explore ${targetNames[0]} Repos on GitHub`,
            status: 'not_started',
          },
          isFallback: false,
        });
      } catch {
        // Fall through to tailored fallback
      }
    }

    return NextResponse.json({
      project: {
        id: `custom-${Date.now()}`,
        title: `${targetNames[0]} Mini-Lab & Case Implementation`,
        level: 'Intermediate',
        skillsTargeted: targetIds,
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
  } catch {
    return NextResponse.json({ error: 'Failed to generate project' }, { status: 400 });
  }
}
