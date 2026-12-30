import { z } from 'zod';

export const ROLE_IDS = [
  'fullstack',
  'aiml',
  'datascience',
  'backend',
  'cybersecurity',
  'devops',
  'embedded_mech',
  'medtech',
  'pharma_clinical',
  'product_analyst',
  'finance_analyst',
  'digital_marketing',
  'uiux',
] as const;

export const RoleIdSchema = z.enum(ROLE_IDS);

export const AuditRequestSchema = z.object({
  resumeText: z.string().trim().min(1, 'Resume text is required').max(12000),
});

export const DiscoverRequestSchema = z.object({
  mode: z.enum(['discover', 'jd']).default('discover'),
  education: z.string().max(200).default(''),
  interests: z.array(z.string().max(80)).max(20).default([]),
  resumeText: z.string().max(12000).default(''),
  jdText: z.string().max(8000).default(''),
});

export const ExplainRequestSchema = z.object({
  skillName: z.string().trim().min(1).max(120),
  explanation: z.string().trim().min(1, 'Explanation is required').max(3000),
});

export const InterviewRequestSchema = z.object({
  action: z.enum(['question', 'evaluate']).default('question'),
  roleId: RoleIdSchema.default('fullstack'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  weakSkills: z.array(z.string().max(100)).max(10).default([]),
  question: z.string().max(1500).default(''),
  userAnswer: z.string().max(4000).default(''),
});

export const ProjectsRequestSchema = z.object({
  roleId: RoleIdSchema.default('fullstack'),
  weakSkillIds: z.array(z.string().max(80)).max(10).default([]),
  weakSkillNames: z.array(z.string().max(100)).max(10).default([]),
  existingTitles: z.array(z.string().max(200)).max(30).default([]),
});

const TaskSchema = z.object({
  id: z.string().max(64),
  title: z.string().max(200),
  isDone: z.boolean(),
});

const RoadmapWeekInputSchema = z.object({
  weekNumber: z.number().int().min(1).max(52),
  timelineLabel: z.string().max(80),
  learningFocus: z.string().max(200),
  suggestedActivity: z.string().max(500),
  estimatedHours: z.number().min(0).max(200),
  skillIds: z.array(z.string().max(80)).max(10),
  tasks: z.array(TaskSchema).max(12),
});

export const RoadmapRequestSchema = z.object({
  mode: z.enum(['generate', 'replan']).default('generate'),
  roleId: RoleIdSchema.default('fullstack'),
  weeklyHours: z.number().min(1).max(80).default(10),
  targetWeeks: z.number().min(2).max(52).default(12),
  gaps: z.array(z.string().max(120)).max(15).default([]),
  existingWeeks: z.array(RoadmapWeekInputSchema).max(12).default([]),
});

export const ProfileActionSchema = z.object({
  action: z.enum(['load', 'save']),
  email: z.string().trim().toLowerCase().email().max(254),
  pin: z.string().trim().min(4).max(12).regex(/^\S+$/),
  state: z.record(z.string(), z.unknown()).optional(),
});

export const MAX_RESUME_FILE_BYTES = 5 * 1024 * 1024; // 5 MiB
export const MAX_PROFILE_STATE_BYTES = 256 * 1024; // 256 KiB
export const ALLOWED_RESUME_EXTENSIONS = ['.pdf', '.txt', '.md'] as const;
