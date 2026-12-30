import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import rolesData from '@/data/roles.json';
import type {
  AppStep,
  CareerRecommendation,
  InterviewAttempt,
  JDMatchResult,
  JobApplicationStatus,
  ProjectTemplate,
  ReplanComparison,
  ReviewCardState,
  RoadmapWeek,
  RoleDefinition,
  RoleId,
  SkillStatus,
  StudentProfile,
  StudyLogEntry,
} from '@/types/career';
import { scheduleReviewCard, type ReviewRating } from '@/lib/reviewQueue';
import {
  calculateProgressPercent,
  calculateReadinessScore,
  formatProjectedEndDate,
} from '@/lib/scoring';

const ROLES = rolesData as RoleDefinition[];

export function getRoleById(id: RoleId | null): RoleDefinition | undefined {
  if (!id) return undefined;
  return ROLES.find((r) => r.id === id);
}

interface CareerState {
  currentStep: AppStep;
  profile: StudentProfile;
  recommendations: CareerRecommendation[];
  recommendationsFallback: boolean;
  jdMatch: JDMatchResult | null;
  skills: SkillStatus[];
  quizTaken: boolean;
  quizAnswers: Record<string, number>;
  roadmap: RoadmapWeek[];
  roadmapFallback: boolean;
  replanComparison: ReplanComparison | null;
  projects: ProjectTemplate[];
  interviewHistory: InterviewAttempt[];
  studyLogs: StudyLogEntry[];
  savedJobs: Record<string, JobApplicationStatus>;
  reviewProgress: Record<string, ReviewCardState>;

  // Actions
  setStep: (step: AppStep) => void;
  updateProfile: (partial: Partial<StudentProfile>) => void;
  loadSampleStudent: () => void;
  selectTargetRole: (roleId: RoleId, claimedSkillNames?: string[]) => void;
  setRecommendations: (recs: CareerRecommendation[], isFallback?: boolean) => void;
  setJDMatch: (match: JDMatchResult | null) => void;
  submitQuiz: (answers: Record<string, number>) => void;
  retakeQuiz: () => void;
  setRoadmap: (weeks: RoadmapWeek[], isFallback?: boolean) => void;
  toggleTask: (weekNumber: number, taskId: string) => void;
  applyReplan: (newHours: number, newTargetWeeks: number, updatedWeeks: RoadmapWeek[], note: string, isFallback?: boolean) => void;
  markExplainBackPassed: (skillId: string) => void;
  addProject: (project: ProjectTemplate) => void;
  setProjectStatus: (projectId: string, status: ProjectTemplate['status']) => void;
  completeProjectWithProof: (projectId: string, proofUrl: string) => void;
  clearProjectProof: (projectId: string) => void;
  deleteProject: (projectId: string) => void;
  addInterviewAttempt: (attempt: InterviewAttempt) => void;
  addStudyLog: (weekLabel: string, topic: string, hours: number) => void;
  updateStudyLog: (id: string, partial: Partial<Pick<StudyLogEntry, 'weekLabel' | 'topic' | 'hours'>>) => void;
  deleteStudyLog: (id: string) => void;
  setJobStatus: (applyUrl: string, status: JobApplicationStatus | null) => void;
  gradeReviewCard: (cardId: string, rating: ReviewRating) => void;
  resetAll: () => void;

  // Derived helpers
  getReadinessScore: () => number;
  getProgressPercent: () => number;
}

const initialProfile: StudentProfile = {
  name: '',
  education: '',
  interests: [],
  weeklyHours: 10,
  targetWeeks: 12,
  resumeText: '',
  jdText: '',
  targetRoleId: null,
  goalUnsure: true,
};

function buildInitialSkillsForRole(
  roleId: RoleId,
  claimedLabels: string[] = []
): SkillStatus[] {
  const role = getRoleById(roleId);
  if (!role) return [];
  const lowerClaimed = claimedLabels.map((s) => s.toLowerCase());

  return role.skills.map((s) => {
    const isClaimed = lowerClaimed.some(
      (c) =>
        s.name.toLowerCase().includes(c) ||
        c.includes(s.name.toLowerCase().split(' ')[0])
    );
    return {
      skillId: s.id,
      skillName: s.name,
      weight: s.weight,
      proofLevel: isClaimed ? 'claimed' : 'none',
      quizCorrect: 0,
      quizTotal: 2,
    };
  });
}

export const useCareerStore = create<CareerState>()(
  persist(
    (set, get) => ({
      currentStep: 1,
      profile: initialProfile,
      recommendations: [],
      recommendationsFallback: false,
      jdMatch: null,
      skills: [],
      quizTaken: false,
      quizAnswers: {},
      roadmap: [],
      roadmapFallback: false,
      replanComparison: null,
      projects: [],
      interviewHistory: [],
      studyLogs: [],
      savedJobs: {},
      reviewProgress: {},

      setStep: (step) => set({ currentStep: step }),

      updateProfile: (partial) =>
        set((state) => {
          const nextProfile = { ...state.profile, ...partial };
          // If targetRoleId changed to a different role, sync skills/projects & clear stale roadmap
          if (
            partial.targetRoleId &&
            partial.targetRoleId !== state.profile.targetRoleId
          ) {
            const role = getRoleById(partial.targetRoleId);
            if (role) {
              const claimed = nextProfile.resumeText
                .split(/[,\n.]/)
                .map((s) => s.trim())
                .filter(Boolean);
              return {
                profile: { ...nextProfile, goalUnsure: false },
                skills: buildInitialSkillsForRole(partial.targetRoleId, claimed),
                projects: role.defaultProjects.map((p) => ({ ...p })),
                quizTaken: false,
                quizAnswers: {},
                roadmap: [],
                replanComparison: null,
              };
            }
          }
          return { profile: nextProfile };
        }),

      loadSampleStudent: () => {
        const sampleProfile: StudentProfile = {
          name: 'Aarav Sharma',
          education: 'B.Tech Computer Science, 2nd Year',
          interests: ['Web Apps', 'AI & Problem Solving', 'Building Products'],
          weeklyHours: 10,
          targetWeeks: 12,
          resumeText:
            'B.Tech CSE 2nd Year student. Built static college club website using HTML, CSS, and basic JavaScript. Familiar with Git basics and C++.',
          jdText: '',
          targetRoleId: null,
          selectedRoleIds: [],
          goalUnsure: true,
        };
        set({
          profile: sampleProfile,
          recommendations: [],
          jdMatch: null,
          skills: [],
          quizTaken: false,
          quizAnswers: {},
          roadmap: [],
          replanComparison: null,
          projects: [],
          interviewHistory: [],
          savedJobs: {},
        });
      },

      selectTargetRole: (roleId, claimedSkillNames = []) => {
        const role = getRoleById(roleId);
        if (!role) return;
        const existingClaimed =
          claimedSkillNames.length > 0
            ? claimedSkillNames
            : get().profile.resumeText
                .split(/[,\n.]/)
                .map((s) => s.trim())
                .filter(Boolean);

        set((state) => ({
          profile: {
            ...state.profile,
            targetRoleId: roleId,
            goalUnsure: false,
          },
          skills: buildInitialSkillsForRole(roleId, existingClaimed),
          projects: role.defaultProjects.map((p) => ({ ...p })),
          quizTaken: false,
          quizAnswers: {},
          roadmap: [],
          replanComparison: null,
        }));
      },

      setRecommendations: (recs, isFallback = false) =>
        set({ recommendations: recs, recommendationsFallback: isFallback }),

      setJDMatch: (match) => set({ jdMatch: match }),

      submitQuiz: (answers) => {
        const { profile, skills } = get();
        const role = getRoleById(profile.targetRoleId);
        if (!role) return;

        const updatedSkills = skills.map((skill) => {
          const qs = role.questionBank.filter((q) => q.skillId === skill.skillId);
          let correct = 0;
          qs.forEach((q) => {
            if (answers[q.id] === q.correctIndex) correct += 1;
          });

          let nextProof = skill.proofLevel;
          if (skill.proofLevel !== 'project_backed') {
            if (correct >= 2) {
              nextProof = 'quiz_verified';
            } else if (correct === 1 && skill.proofLevel === 'none') {
              nextProof = 'claimed';
            }
          }

          return {
            ...skill,
            quizCorrect: correct,
            quizTotal: qs.length || 2,
            proofLevel: nextProof,
          };
        });

        set({
          quizTaken: true,
          quizAnswers: answers,
          skills: updatedSkills,
        });
      },

      retakeQuiz: () =>
        set({
          quizTaken: false,
          quizAnswers: {},
        }),

      setRoadmap: (weeks, isFallback = false) =>
        set({ roadmap: weeks, roadmapFallback: isFallback, replanComparison: null }),

      toggleTask: (weekNumber, taskId) =>
        set((state) => ({
          roadmap: state.roadmap.map((w) =>
            w.weekNumber === weekNumber
              ? {
                  ...w,
                  tasks: w.tasks.map((t) =>
                    t.id === taskId ? { ...t, isDone: !t.isDone } : t
                  ),
                }
              : w
          ),
        })),

      applyReplan: (newHours, newTargetWeeks, updatedWeeks, note, isFallback = false) =>
        set((state) => {
          const prevHours = state.profile.weeklyHours;
          const prevWeeks = state.profile.targetWeeks;
          const newTotalWeeks = Math.max(4, newTargetWeeks || prevWeeks);
          return {
            profile: {
              ...state.profile,
              weeklyHours: newHours,
              targetWeeks: newTotalWeeks,
            },
            roadmap: updatedWeeks,
            roadmapFallback: isFallback,
            replanComparison: {
              previousHours: prevHours,
              newHours,
              previousTotalWeeks: prevWeeks,
              newTotalWeeks,
              previousEndDate: formatProjectedEndDate(prevWeeks),
              newEndDate: formatProjectedEndDate(newTotalWeeks),
              note,
              isFallback,
            },
          };
        }),

      markExplainBackPassed: (skillId) =>
        set((state) => ({
          skills: state.skills.map((s) =>
            s.skillId === skillId
              ? {
                  ...s,
                  explainBackPassed: true,
                  proofLevel:
                    s.proofLevel === 'none' || s.proofLevel === 'claimed'
                      ? 'quiz_verified'
                      : s.proofLevel,
                }
              : s
          ),
        })),

      addProject: (project) =>
        set((state) => ({
          projects: [project, ...state.projects],
        })),

      setProjectStatus: (projectId, status) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId ? { ...p, status } : p
          ),
        })),

      completeProjectWithProof: (projectId, proofUrl) =>
        set((state) => {
          const trimmed = proofUrl.trim();
          if (!trimmed) return state;

          const targetProject = state.projects.find((p) => p.id === projectId);
          if (!targetProject) return state;

          const updatedProjects = state.projects.map((p) =>
            p.id === projectId
              ? { ...p, status: 'completed' as const, proofUrl: trimmed }
              : p
          );

          const updatedSkills = state.skills.map((s) =>
            targetProject.skillsTargeted.includes(s.skillId)
              ? {
                  ...s,
                  proofLevel: 'project_backed' as const,
                  projectProofUrl: trimmed,
                }
              : s
          );

          return {
            projects: updatedProjects,
            skills: updatedSkills,
          };
        }),

      clearProjectProof: (projectId) =>
        set((state) => {
          const updatedProjects = state.projects.map((p) =>
            p.id === projectId
              ? { ...p, status: 'in_progress' as const, proofUrl: undefined }
              : p
          );
          const updatedSkills = state.skills.map((s) => {
            const otherCompleted = updatedProjects.find(
              (p) => p.status === 'completed' && p.proofUrl && p.skillsTargeted.includes(s.skillId)
            );
            if (otherCompleted) {
              return { ...s, proofLevel: 'project_backed' as const, projectProofUrl: otherCompleted.proofUrl };
            }
            if (s.proofLevel !== 'project_backed') return s;
            const fallbackProof =
              s.quizCorrect >= 2 || s.explainBackPassed
                ? ('quiz_verified' as const)
                : s.quizCorrect === 1
                  ? ('claimed' as const)
                  : ('none' as const);
            return { ...s, proofLevel: fallbackProof, projectProofUrl: undefined };
          });
          return { projects: updatedProjects, skills: updatedSkills };
        }),

      deleteProject: (projectId) =>
        set((state) => {
          const updatedProjects = state.projects.filter((p) => p.id !== projectId);
          const updatedSkills = state.skills.map((s) => {
            const otherCompleted = updatedProjects.find(
              (p) => p.status === 'completed' && p.proofUrl && p.skillsTargeted.includes(s.skillId)
            );
            if (otherCompleted) {
              return { ...s, proofLevel: 'project_backed' as const, projectProofUrl: otherCompleted.proofUrl };
            }
            if (s.proofLevel !== 'project_backed') return s;
            const fallbackProof =
              s.quizCorrect >= 2 || s.explainBackPassed
                ? ('quiz_verified' as const)
                : s.quizCorrect === 1
                  ? ('claimed' as const)
                  : ('none' as const);
            return { ...s, proofLevel: fallbackProof, projectProofUrl: undefined };
          });
          return { projects: updatedProjects, skills: updatedSkills };
        }),

      addInterviewAttempt: (attempt) =>
        set((state) => ({
          interviewHistory: [attempt, ...state.interviewHistory],
        })),

      addStudyLog: (weekLabel, topic, hours) =>
        set((state) => ({
          studyLogs: [
            {
              id: `${Date.now()}`,
              date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
              weekLabel,
              topic,
              hours,
            },
            ...state.studyLogs,
          ],
        })),

      updateStudyLog: (id, partial) =>
        set((state) => ({
          studyLogs: state.studyLogs.map((entry) =>
            entry.id === id ? { ...entry, ...partial } : entry
          ),
        })),

      deleteStudyLog: (id) =>
        set((state) => ({
          studyLogs: state.studyLogs.filter((entry) => entry.id !== id),
        })),

      setJobStatus: (applyUrl, status) =>
        set((state) => {
          const next = { ...state.savedJobs };
          if (status === null) {
            delete next[applyUrl];
          } else {
            next[applyUrl] = status;
          }
          return { savedJobs: next };
        }),

      gradeReviewCard: (cardId, rating) =>
        set((state) => ({
          reviewProgress: {
            ...state.reviewProgress,
            [cardId]: scheduleReviewCard(state.reviewProgress[cardId], rating),
          },
        })),

      resetAll: () =>
        set({
          currentStep: 1,
          profile: initialProfile,
          recommendations: [],
          recommendationsFallback: false,
          jdMatch: null,
          skills: [],
          quizTaken: false,
          quizAnswers: {},
          roadmap: [],
          roadmapFallback: false,
          replanComparison: null,
          projects: [],
          interviewHistory: [],
          studyLogs: [],
          savedJobs: {},
          reviewProgress: {},
        }),

      getReadinessScore: () => calculateReadinessScore(get().skills),
      getProgressPercent: () => calculateProgressPercent(get().roadmap),
    }),
    {
      name: 'unsaid-career-compass-v1',
    }
  )
);
