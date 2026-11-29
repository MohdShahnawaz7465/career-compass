import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { z } from 'zod';
import { getGeminiModel } from '@/lib/ai';

const AuditSchema = z.object({
  extractedSkills: z.array(z.string()),
  experienceLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  missingProofWarnings: z.array(z.string()),
});

const KNOWN_SKILLS = [
  'HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js',
  'Python', 'SQL', 'PostgreSQL', 'MongoDB', 'Git', 'Docker', 'FastAPI',
  'Pandas', 'NumPy', 'Scikit-learn', 'Machine Learning', 'Statistics', 'REST APIs',
];

function buildFallbackAudit(resumeText: string) {
  const lower = resumeText.toLowerCase();
  const extracted = KNOWN_SKILLS.filter((s) => lower.includes(s.toLowerCase()));
  const hasProjectWords =
    lower.includes('built') || lower.includes('project') || lower.includes('deployed') || lower.includes('github');

  return {
    extractedSkills: extracted.length ? extracted : ['Programming Basics', 'Problem Solving'],
    experienceLevel: extracted.length >= 6 ? 'Intermediate' : 'Beginner',
    missingProofWarnings: hasProjectWords
      ? ['Verify your claimed skills with our 10-question check before building your roadmap.']
      : ['You listed skills without live project links — back them with a GitHub project to boost Readiness.'],
    isFallback: true,
  };
}

export async function POST(req: NextRequest) {
  try {
    const { resumeText = '' } = await req.json();
    if (!resumeText.trim()) {
      return NextResponse.json({ error: 'Resume text is required' }, { status: 400 });
    }

    const model = getGeminiModel();
    if (!model) {
      return NextResponse.json(buildFallbackAudit(resumeText));
    }

    try {
      const { object } = await generateObject({
        model,
        schema: AuditSchema,
        prompt: `Extract technical skills from this student's resume/bio text, estimate experience level, and note 1-2 honest warnings where skills are claimed without concrete project proof.
Text: "${resumeText}"
Keep warnings short and mentor-like.`,
      });
      return NextResponse.json({ ...object, isFallback: false });
    } catch {
      return NextResponse.json(buildFallbackAudit(resumeText));
    }
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
