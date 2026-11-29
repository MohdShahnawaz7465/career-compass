import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { z } from 'zod';
import { getGeminiModel } from '@/lib/ai';

const ExplainSchema = z.object({
  understood: z.boolean(),
  score: z.number().min(1).max(10),
  feedback: z.string(),
  followUpQuestion: z.string(),
});

export async function POST(req: NextRequest) {
  try {
    const { skillName = '', explanation = '' } = await req.json();
    if (!explanation.trim()) {
      return NextResponse.json({ error: 'Explanation is required' }, { status: 400 });
    }

    const model = getGeminiModel();
    if (!model) {
      const words = explanation.trim().split(/\s+/).length;
      const skillWords = skillName
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w: string) => w.length >= 3);
      const lowerExp = explanation.toLowerCase();
      const mentionsConcept =
        skillWords.some((w: string) => lowerExp.includes(w)) ||
        /\b(because|example|used for|helps|when|data|api|model|user|test|design)\b/.test(lowerExp);
      const understood = words >= 15 && mentionsConcept;
      return NextResponse.json({
        understood,
        score: understood ? 8 : 4,
        feedback: understood
          ? `Good clarity on ${skillName}! You explained the core idea in your own words.`
          : `Needs more depth (${words} words). Explain *how* ${skillName} works and include a concrete example.`,
        followUpQuestion: `Can you give one real-world bug or scenario where ${skillName} saved the day?`,
        isFallback: true,
      });
    }

    try {
      const { object } = await generateObject({
        model,
        schema: ExplainSchema,
        prompt: `You are a supportive senior engineer doing an "Explain-Back" check.
Topic: ${skillName}
Student's explanation in their own words: "${explanation}"

Evaluate honestly if they actually understand the concept (understood = true if score >= 6).
Give 2 short human sentences of feedback, plus 1 smart follow-up question to deepen their thinking.`,
      });
      return NextResponse.json({ ...object, isFallback: false });
    } catch {
      return NextResponse.json({
        understood: explanation.trim().split(/\s+/).length >= 12,
        score: 7,
        feedback: `Nice effort explaining ${skillName}. Keep tying concepts back to real projects.`,
        followUpQuestion: `What trade-off or edge case would you watch out for when using ${skillName}?`,
        isFallback: true,
      });
    }
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
