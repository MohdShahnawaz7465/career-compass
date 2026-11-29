import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { extractText } from 'unpdf';
import { z } from 'zod';
import { getGeminiModel } from '@/lib/ai';

const ParseResumeSchema = z.object({
  cleanSummaryText: z.string(),
  extractedSkills: z.array(z.string()),
  experienceLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  missingProofWarnings: z.array(z.string()),
});

const KNOWN_SKILLS = [
  'HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js',
  'Python', 'C++', 'Java', 'SQL', 'PostgreSQL', 'MongoDB', 'Git', 'GitHub',
  'Docker', 'FastAPI', 'Flask', 'Pandas', 'NumPy', 'Scikit-learn',
  'Machine Learning', 'Deep Learning', 'NLP', 'REST APIs', 'Tailwind', 'Linux',
];

function extractSkillsLocally(text: string) {
  const lower = text.toLowerCase();
  const extracted = KNOWN_SKILLS.filter((s) => lower.includes(s.toLowerCase()));
  const hasLinks = lower.includes('github.com') || lower.includes('vercel.app') || lower.includes('project');

  return {
    extractedSkills: extracted.length ? extracted : ['Programming Basics', 'Problem Solving'],
    experienceLevel: extracted.length >= 7 ? 'Intermediate' : 'Beginner',
    missingProofWarnings: hasLinks
      ? ['Verify your claimed skills with our 10-question check to unlock Quiz-Verified status.']
      : ['Skills found, but no live GitHub/project links detected — back them with a project in Step 5.'],
  };
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'File is required' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const uint8 = new Uint8Array(bytes);
    const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';

    let extractedRawText = '';

    if (isPdf) {
      try {
        const result = await extractText(uint8, { mergePages: true });
        extractedRawText = (Array.isArray(result.text) ? result.text.join('\n') : result.text || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 3000);
      } catch {
        extractedRawText = '';
      }
    } else {
      extractedRawText = Buffer.from(bytes)
        .toString('utf8')
        .replace(/[^\x20-\x7E\n]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 3000);
    }

    if (!extractedRawText) {
      return NextResponse.json({
        cleanSummaryText: `Could not read text from ${file.name}. Please paste your skills/projects summary here.`,
        extractedSkills: ['Problem Solving'],
        experienceLevel: 'Beginner',
        missingProofWarnings: ['Paste your resume text directly for accurate skill extraction.'],
        isFallback: true,
      });
    }

    const model = getGeminiModel();
    if (model) {
      try {
        const { object } = await generateObject({
          model,
          schema: ParseResumeSchema,
          prompt: `Summarize this student's resume into a clean 4-5 line plain-text summary (cleanSummaryText), extract technical skills (extractedSkills), estimate experienceLevel, and give 1-2 short missingProofWarnings:\n\n${extractedRawText}`,
        });
        return NextResponse.json({ ...object, isFallback: false });
      } catch {
        // Fall through to clean local extraction using the real extracted PDF text!
      }
    }

    const localAudit = extractSkillsLocally(extractedRawText);
    return NextResponse.json({
      cleanSummaryText: extractedRawText.slice(0, 900),
      ...localAudit,
      isFallback: true,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to parse resume' }, { status: 500 });
  }
}
