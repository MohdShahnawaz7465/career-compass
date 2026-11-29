import { NextRequest, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { z } from 'zod';
import { getGeminiModel } from '@/lib/ai';
import rolesData from '@/data/roles.json';
import type { RoleDefinition, RoleId } from '@/types/career';

const ROLES = rolesData as RoleDefinition[];

const QuestionSchema = z.object({
  question: z.string(),
});

const EvalSchema = z.object({
  score: z.number().min(1).max(10),
  strengths: z.array(z.string()),
  missingKeywords: z.array(z.string()),
  modelAnswer: z.string(),
});

const FALLBACK_QUESTIONS: Record<RoleId, string[]> = {
  fullstack: [
    'How do you decide what state belongs in React local state vs. URL/server state, and how do you handle API loading/error states cleanly?',
    'Walk me through what happens from the moment a user submits a login form in Next.js to storing a record in PostgreSQL.',
  ],
  aiml: [
    'Your model has 95% accuracy on training data and 62% on validation. How do you systematically diagnose and fix this?',
    'Why is accuracy misleading on imbalanced datasets, and which metrics would you report instead?',
  ],
  datascience: [
    'A stakeholder says signups dropped 15% this week. How do you use SQL and metrics to investigate the root cause?',
    'Explain p-value and statistical power to a non-technical product manager.',
  ],
  backend: [
    'How would you diagnose and fix an API endpoint that suddenly jumped from 80ms to 3 seconds under traffic?',
    'Explain how you would design a rate limiter and secure password storage for an authentication service.',
  ],
  cybersecurity: [
    'Explain how SQL Injection happens and how parameterized queries stop it completely.',
    'If you spot 500 failed SSH login attempts in 2 minutes in your logs, what steps do you take first?',
  ],
  devops: [
    'How do multi-stage Docker builds shrink image size, and what goes into a good CI pipeline?',
    'A production container keeps restarting under traffic. How do you debug it step by step?',
  ],
  medtech: [
    'Why is Sensitivity (Recall) often more critical than overall accuracy in a medical screening model?',
    'How do you de-identify patient records before sharing clinical data with an analytics team?',
  ],
  product_analyst: [
    'Daily active users dropped 15% yesterday. Walk me through how you would segment and find the root cause.',
    'An app has high downloads but low Day-30 retention and LTV < CAC. What metrics and fixes do you propose?',
  ],
  uiux: [
    'Walk me through how you redesigned a confusing user flow from user research to final Figma prototype.',
    'How do you balance visual aesthetics with WCAG accessibility and developer handoff speed?',
  ],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      action = 'question',
      roleId = 'fullstack',
      weakSkills = [],
      question = '',
      userAnswer = '',
    } = body as {
      action: 'question' | 'evaluate';
      roleId: RoleId;
      weakSkills?: string[];
      question?: string;
      userAnswer?: string;
    };

    const role = ROLES.find((r) => r.id === roleId) || ROLES[0];
    const model = getGeminiModel();

    if (action === 'question') {
      if (!model) {
        const list = FALLBACK_QUESTIONS[roleId] || FALLBACK_QUESTIONS.fullstack;
        return NextResponse.json({
          question: list[Math.floor(Math.random() * list.length)],
          isFallback: true,
        });
      }
      try {
        const { object } = await generateObject({
          model,
          schema: QuestionSchema,
          prompt: `Ask ONE practical, realistic entry-level technical interview question for a ${role.title} candidate.
Focus lightly on: ${weakSkills.join(', ') || role.skills[0].name}.
Keep it clear, conversational, and answerable in 3–5 sentences.`,
        });
        return NextResponse.json({ question: object.question, isFallback: false });
      } catch {
        return NextResponse.json({
          question: FALLBACK_QUESTIONS[roleId][0],
          isFallback: true,
        });
      }
    }

    // action === 'evaluate'
    if (!model) {
      const len = userAnswer.trim().split(/\s+/).length;
      const score = len > 35 ? 8 : len > 15 ? 6 : 4;
      return NextResponse.json({
        score,
        strengths: [
          len > 15 ? 'Clear, direct attempt at structuring the answer.' : 'Concise starting point.',
        ],
        missingKeywords: ['Concrete trade-offs', 'Real metric or example', 'Edge-case handling'],
        modelAnswer: `A strong ${role.title} answer states the core mechanism first, gives one concrete example from a project, and mentions a trade-off or edge case you'd check in production.`,
        isFallback: true,
      });
    }

    try {
      const { object } = await generateObject({
        model,
        schema: EvalSchema,
        prompt: `You are a fair, constructive ${role.title} interviewer.
Question: "${question}"
Candidate Answer: "${userAnswer}"

Grade 1–10. List 1–2 strengths, 2–3 missing keywords/concepts, and a crisp 3-sentence model answer.`,
      });
      return NextResponse.json({ ...object, isFallback: false });
    } catch {
      return NextResponse.json({
        score: 7,
        strengths: ['Good intuition on the core concept.'],
        missingKeywords: ['Edge cases', 'Performance/scale trade-off'],
        modelAnswer: `Lead with the direct answer, back it up with a specific tool or metric, and mention one edge case you'd handle.`,
        isFallback: true,
      });
    }
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
