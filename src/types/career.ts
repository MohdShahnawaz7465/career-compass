export type RoleField =
  | 'Engineering & Tech'
  | 'Medical & Healthcare'
  | 'Business & Finance'
  | 'Design & Creative';

export type RoleId =
  | 'fullstack'
  | 'aiml'
  | 'datascience'
  | 'backend'
  | 'cybersecurity'
  | 'devops'
  | 'embedded_mech'
  | 'medtech'
  | 'pharma_clinical'
  | 'product_analyst'
  | 'finance_analyst'
  | 'digital_marketing'
  | 'uiux';

export type SkillProofLevel =
  | 'none'
  | 'claimed'
  | 'quiz_verified'
  | 'project_backed';

export type JobApplicationStatus = 'saved' | 'applied' | 'interviewing';
export type InterviewDifficulty = 'easy' | 'medium' | 'hard';

export interface StudentProfile {
  name: string;
  education: string;
  interests: string[];
  weeklyHours: number;
  targetWeeks: number;
  resumeText: string;
  jdText: string;
  targetRoleId: RoleId | null;
  selectedRoleIds?: RoleId[];
  goalUnsure: boolean;
}

export interface SkillStatus {
  skillId: string;
  skillName: string;
  weight: number; // e.g. 20 (sum of weights for a role = 100)
  proofLevel: SkillProofLevel;
  quizCorrect: number; // 0, 1, or 2
  quizTotal: number; // 2
  projectProofUrl?: string;
  explainBackPassed?: boolean;
}

export interface QuizQuestion {
  id: string;
  skillId: string;
  skillName: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TestDriveConfig {
  type: 'sandpack' | 'scenario';
  title: string;
  prompt: string;
  hint: string;
  // For Sandpack JS/React live editor
  sandpackFiles?: Record<string, string>;
  // For non-JS roles (AI/ML, Data, Backend)
  scenarioCode?: string;
  scenarioOptions?: string[];
  scenarioCorrectIndex?: number;
  scenarioExplanation?: string;
}

export interface InterviewResource {
  title: string;
  url: string;
  type: 'Guide' | 'Practice' | 'System Design' | 'Cheat Sheet';
}

export interface RoleSkillDef {
  id: string;
  name: string;
  weight: number;
  description: string;
  recommendedSources?: { title: string; url: string; tag: string }[];
}

export interface ProjectTemplate {
  id: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Capstone';
  skillsTargeted: string[]; // skillIds
  stack: string[];
  description: string;
  deliverables: string[];
  referenceRepoUrl?: string;
  referenceRepoLabel?: string;
  status: 'not_started' | 'in_progress' | 'completed';
  proofUrl?: string;
}

export interface JobOpening {
  title: string;
  companyType: string;
  location: string;
  skills: string[];
  applyUrl: string;
}

export interface LiveJobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  category: string;
  salary?: string;
  publishedAt: string;
  applyUrl: string;
  tags: string[];
  snippet: string;
  source: 'remotive' | 'arbeitnow';
}

export interface ReviewCard {
  id: string;
  kind: 'quiz' | 'interview';
  skillOrTopic: string;
  front: string;
  back: string;
}

export interface ReviewCardState {
  intervalDays: number;
  streak: number;
  dueAt: number; // epoch ms
}

export interface RoleDefinition {
  id: RoleId;
  field: RoleField;
  title: string;
  tagline: string;
  description: string;
  avgDemand: string;
  skills: RoleSkillDef[];
  testDrive: TestDriveConfig;
  questionBank: QuizQuestion[];
  defaultProjects: ProjectTemplate[];
  interviewResources: InterviewResource[];
  jobOpenings?: JobOpening[];
}

export interface CareerRecommendation {
  roleId: RoleId;
  title: string;
  matchPercent: number;
  reason: string;
  starterSkills: string[];
  nextStep: string;
  isFallback?: boolean;
}

export interface RoadmapTask {
  id: string;
  title: string;
  isDone: boolean;
}

export interface RoadmapWeek {
  weekNumber: number;
  timelineLabel: string; // e.g. "Weeks 1–2" or "Week 1"
  learningFocus: string;
  suggestedActivity: string;
  estimatedHours: number;
  skillIds: string[];
  tasks: RoadmapTask[];
}

export interface ReplanComparison {
  previousHours: number;
  newHours: number;
  previousTotalWeeks: number;
  newTotalWeeks: number;
  previousEndDate: string;
  newEndDate: string;
  note: string;
  isFallback?: boolean;
}

export interface ExplainBackResult {
  understood: boolean;
  score: number; // 1-10
  feedback: string;
  followUpQuestion: string;
  isFallback?: boolean;
}

export interface InterviewFeedback {
  score: number; // 1-10
  strengths: string[];
  missingKeywords: string[];
  modelAnswer: string;
  isFallback?: boolean;
}

export interface InterviewAttempt {
  id: string;
  roleId: RoleId;
  question: string;
  userAnswer: string;
  difficulty?: InterviewDifficulty;
  feedback: InterviewFeedback;
  createdAt: string;
}

export interface JDMatchResult {
  matchedSkills: string[];
  missingSkills: string[];
  matchPercent: number;
  suggestedRoleId: RoleId;
  summary: string;
  isFallback?: boolean;
}

export interface StudyLogEntry {
  id: string;
  date: string;
  weekLabel: string;
  topic: string;
  hours: number;
}

export type AppStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;
