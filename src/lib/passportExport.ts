import type {
  ProjectTemplate,
  SkillStatus,
  StudentProfile,
  StudyLogEntry,
} from '@/types/career';
import { PROOF_MULTIPLIER } from './scoring.ts';

export function isValidProofUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      parsed.hostname.includes('.') &&
      parsed.pathname.length > 1
    );
  } catch {
    return false;
  }
}

export function isRepoHostUrl(raw: string): boolean {
  try {
    const host = new URL(raw.trim()).hostname.toLowerCase();
    return (
      host.includes('github.com') ||
      host.includes('gitlab.com') ||
      host.includes('bitbucket.org') ||
      host.includes('vercel.app') ||
      host.includes('netlify.app')
    );
  } catch {
    return false;
  }
}

export function buildPassportMarkdown(args: {
  profile: StudentProfile;
  roleTitle: string;
  readinessScore: number;
  progressPercent: number;
  skills: SkillStatus[];
  projects: ProjectTemplate[];
  studyLogs: StudyLogEntry[];
}): string {
  const { profile, roleTitle, readinessScore, progressPercent, skills, projects, studyLogs } = args;
  const studentName = profile.name.trim() || 'Student';
  const totalStudyHours = studyLogs.reduce((sum, entry) => sum + entry.hours, 0);
  const completedProjects = projects.filter((p) => p.status === 'completed' && p.proofUrl);
  const dateStr = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const skillLines = skills.map((s) => {
    const pct = Math.round(PROOF_MULTIPLIER[s.proofLevel] * 100);
    const label = s.proofLevel.replace('_', ' ');
    const link = s.projectProofUrl ? ` — [Proof](${s.projectProofUrl})` : '';
    return `- **${s.skillName}** (${s.weight}% weight): ${label} (${pct}% credit)${link}`;
  });

  const projectLines = completedProjects.length
    ? completedProjects.map((p) => `- **${p.title}** (${p.level}) — ${p.proofUrl}`)
    : ['- _No completed project proof URLs submitted yet._'];

  return [
    `# Career Compass — Skill Passport`,
    ``,
    `**Candidate:** ${studentName}${profile.education ? ` (${profile.education})` : ''}`,
    `**Target Role:** ${roleTitle}`,
    `**Verified Readiness:** ${readinessScore}% | **Roadmap Effort:** ${progressPercent}% | **Logged Study:** ${totalStudyHours}h`,
    `**Generated:** ${dateStr}`,
    ``,
    `## Skill Verification Breakdown`,
    ...skillLines,
    ``,
    `## Proof-of-Work Projects`,
    ...projectLines,
    ``,
    `_Scoring: Not Verified (0%) · Claimed (20%) · Quiz / Explain-Back Verified (60%) · Project-Backed (100%)._`,
  ].join('\n');
}

export function buildOutreachPitch(args: {
  profile: StudentProfile;
  roleTitle: string;
  readinessScore: number;
  skills: SkillStatus[];
  projects: ProjectTemplate[];
}): string {
  const { profile, roleTitle, readinessScore, skills, projects } = args;
  const name = profile.name.trim() || '[Your Name]';
  const edu = profile.education.trim() ? ` (${profile.education.trim()})` : '';
  const verified = skills
    .filter((s) => s.proofLevel === 'project_backed' || s.proofLevel === 'quiz_verified')
    .map((s) => s.skillName);
  const topProject = projects.find((p) => p.status === 'completed' && p.proofUrl);

  const skillLine = verified.length
    ? `I've verified hands-on skills in ${verified.slice(0, 3).join(', ')} (${readinessScore}% target-role readiness).`
    : `I'm actively building core skills for ${roleTitle} (${readinessScore}% target-role readiness).`;

  const projectLine = topProject
    ? `Recently, I shipped "${topProject.title}" — you can review the code here: ${topProject.proofUrl}`
    : `I'd love to share my portfolio projects and learn what qualities stand out on your team.`;

  return `Hi [Hiring Manager / Recruiter Name],

I'm ${name}${edu}, applying for entry-level / internship ${roleTitle} opportunities. ${skillLine}

${projectLine}

Would you be open to a quick 10-minute chat or pointing me to the best way to apply?

Thanks for your time!
${name}`;
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/markdown;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
