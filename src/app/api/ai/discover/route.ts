import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { z } from 'zod';
import { getGeminiModel } from '@/lib/ai';
import rolesData from '@/data/roles.json';
import type { CareerRecommendation, JDMatchResult, RoleDefinition, RoleId } from '@/types/career';

const ROLES = rolesData as RoleDefinition[];

const DiscoverSchema = z.object({
  recommendations: z.array(
    z.object({
      roleId: z.enum(['fullstack', 'aiml', 'datascience', 'backend', 'cybersecurity', 'devops', 'medtech', 'product_analyst', 'uiux']),
      title: z.string(),
      matchPercent: z.number().min(30).max(99),
      reason: z.string(),
      starterSkills: z.array(z.string()),
      nextStep: z.string(),
    })
  ),
});

const JDSchema = z.object({
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  matchPercent: z.number().min(10).max(99),
  suggestedRoleId: z.enum(['fullstack', 'aiml', 'datascience', 'backend', 'cybersecurity', 'devops', 'medtech', 'product_analyst', 'uiux']),
  summary: z.string(),
});

function buildFallbackRecommendations(interests: string[], resumeText: string): CareerRecommendation[] {
  const text = `${interests.join(' ')} ${resumeText}`.toLowerCase();
  const isAI = text.includes('ai') || text.includes('ml') || text.includes('python') || text.includes('data');
  const isBackend = text.includes('api') || text.includes('sql') || text.includes('backend') || text.includes('docker');

  const ordered: RoleId[] = isAI
    ? ['aiml', 'datascience', 'fullstack']
    : isBackend
      ? ['backend', 'fullstack', 'datascience']
      : ['fullstack', 'backend', 'aiml'];

  return ordered.map((roleId, idx) => {
    const role = ROLES.find((r) => r.id === roleId)!;
    return {
      roleId,
      title: role.title,
      matchPercent: idx === 0 ? 86 : idx === 1 ? 74 : 63,
      reason:
        idx === 0
          ? `Strong alignment with your background and interests (${interests.slice(0, 2).join(', ') || 'problem solving'}).`
          : `Good secondary fit — leverages transferable fundamentals from your profile.`,
      starterSkills: role.skills.slice(0, 3).map((s) => s.name),
      nextStep: `Try the 10-min ${role.title} Test Drive to see if you enjoy the day-to-day work.`,
      isFallback: true,
    };
  });
}

function buildFallbackJDMatch(jdText: string, resumeText: string): JDMatchResult {
  const jdLower = jdText.toLowerCase();
  const resLower = resumeText.toLowerCase();

  let suggestedRoleId: RoleId = 'fullstack';
  if (jdLower.includes('owasp') || jdLower.includes('penetration') || jdLower.includes('siem') || jdLower.includes('cyber')) {
    suggestedRoleId = 'cybersecurity';
  } else if (jdLower.includes('terraform') || jdLower.includes('kubernetes') || jdLower.includes('ci/cd') || jdLower.includes('devops')) {
    suggestedRoleId = 'devops';
  } else if (jdLower.includes('clinical') || jdLower.includes('ehr') || jdLower.includes('biostat') || jdLower.includes('health')) {
    suggestedRoleId = 'medtech';
  } else if (jdLower.includes('figma') || jdLower.includes('wireframe') || jdLower.includes('wcag') || jdLower.includes('ui/ux')) {
    suggestedRoleId = 'uiux';
  } else if (jdLower.includes('unit economics') || jdLower.includes('cac') || jdLower.includes('product analyst') || jdLower.includes('business analyst')) {
    suggestedRoleId = 'product_analyst';
  } else if (jdLower.includes('machine learning') || jdLower.includes('pytorch') || jdLower.includes('llm')) {
    suggestedRoleId = 'aiml';
  } else if (jdLower.includes('sql') && (jdLower.includes('a/b') || jdLower.includes('analytics'))) {
    suggestedRoleId = 'datascience';
  } else if (jdLower.includes('docker') || jdLower.includes('redis') || jdLower.includes('microservice')) {
    suggestedRoleId = 'backend';
  }

  const role = ROLES.find((r) => r.id === suggestedRoleId)!;
  const matched: string[] = [];
  const missing: string[] = [];

  role.skills.forEach((s) => {
    const firstWord = s.name.toLowerCase().split(/[\s,&]+/)[0];
    if (resLower.includes(firstWord)) matched.push(s.name);
    else missing.push(s.name);
  });

  const matchPercent = Math.max(
    25,
    Math.round((matched.length / Math.max(1, role.skills.length)) * 100)
  );

  return {
    matchedSkills: matched.length ? matched : ['Programming Basics'],
    missingSkills: missing.length ? missing : role.skills.slice(0, 3).map((s) => s.name),
    matchPercent,
    suggestedRoleId,
    summary: `This JD aligns closest with ${role.title}. Focus on closing ${missing.slice(0, 2).join(' and ')} first.`,
    isFallback: true,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { mode = 'discover', education = '', interests = [], resumeText = '', jdText = '' } = body;

    const model = getGeminiModel();

    if (mode === 'jd' && jdText.trim()) {
      if (!model) {
        return NextResponse.json(buildFallbackJDMatch(jdText, resumeText));
      }
      try {
        const { object } = await generateObject({
          model,
          schema: JDSchema,
          prompt: `You are a concise, honest tech career mentor. Compare this student's background/resume against the Job Description (JD).
Student Resume/Skills: ${resumeText || 'Beginner CS student'}
Job Description: ${jdText}
Pick the closest roleId from: fullstack, aiml, datascience, backend.
Keep summary to 2 short human sentences.`,
        });
        return NextResponse.json({ ...object, isFallback: false });
      } catch {
        return NextResponse.json(buildFallbackJDMatch(jdText, resumeText));
      }
    }

    if (!model) {
      return NextResponse.json({
        recommendations: buildFallbackRecommendations(interests, resumeText),
        isFallback: true,
      });
    }

    try {
      const { object } = await generateObject({
        model,
        schema: DiscoverSchema,
        prompt: `You are an empathetic, practical tech career mentor for students.
Student Education: ${education || 'B.Tech CS Student'}
Interests: ${interests.join(', ') || 'Technology & Problem Solving'}
Resume / Skills: ${resumeText || 'Beginner programming'}

Rank the top 3 career paths from ONLY these roleIds: fullstack, aiml, datascience, backend, cybersecurity, devops, medtech, product_analyst, uiux.
Be honest, concise, and specific (max 2 sentences per reason).`,
      });
      return NextResponse.json({
        recommendations: object.recommendations.map((r) => ({ ...r, isFallback: false })),
        isFallback: false,
      });
    } catch {
      return NextResponse.json({
        recommendations: buildFallbackRecommendations(interests, resumeText),
        isFallback: true,
      });
    }
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
