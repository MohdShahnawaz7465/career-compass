import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOutreachPitch,
  buildPassportMarkdown,
  isRepoHostUrl,
  isValidProofUrl,
} from '../src/lib/passportExport.ts';

const sampleProfile = {
  name: 'Aarav Sharma',
  education: 'B.Tech CSE 3rd Year',
  interests: ['Web Apps'],
  weeklyHours: 10,
  targetWeeks: 12,
  resumeText: 'React, SQL',
  jdText: '',
  targetRoleId: 'fullstack' as const,
  goalUnsure: false,
};

const sampleSkills = [
  {
    skillId: 'react',
    skillName: 'React & Next.js',
    weight: 60,
    proofLevel: 'project_backed' as const,
    quizCorrect: 2,
    quizTotal: 2,
    projectProofUrl: 'https://github.com/aarav/taskflow',
  },
  {
    skillId: 'sql',
    skillName: 'SQL & Databases',
    weight: 40,
    proofLevel: 'claimed' as const,
    quizCorrect: 0,
    quizTotal: 2,
  },
];

const sampleProjects = [
  {
    id: 'p1',
    title: 'TaskFlow Kanban',
    level: 'Capstone' as const,
    skillsTargeted: ['react'],
    stack: ['Next.js', 'PostgreSQL'],
    description: 'Kanban board app',
    deliverables: ['Auth', 'CRUD'],
    status: 'completed' as const,
    proofUrl: 'https://github.com/aarav/taskflow',
  },
];

test('isValidProofUrl and isRepoHostUrl validate links accurately', () => {
  assert.equal(isValidProofUrl('https://github.com/aarav/taskflow'), true);
  assert.equal(isValidProofUrl('https://example.com'), false);
  assert.equal(isValidProofUrl('javascript:alert(1)'), false);
  assert.equal(isRepoHostUrl('https://github.com/aarav/taskflow'), true);
  assert.equal(isRepoHostUrl('https://my-app.vercel.app/demo'), true);
  assert.equal(isRepoHostUrl('https://example.com/page'), false);
});

test('buildPassportMarkdown includes candidate, readiness, skills, projects, and study hours', () => {
  const md = buildPassportMarkdown({
    profile: sampleProfile,
    roleTitle: 'Full Stack Developer',
    readinessScore: 68,
    progressPercent: 50,
    skills: sampleSkills,
    projects: sampleProjects,
    studyLogs: [{ id: '1', date: '1 Jan', weekLabel: 'Week 1', topic: 'React', hours: 3 }],
  });
  assert.match(md, /Aarav Sharma/);
  assert.match(md, /Full Stack Developer/);
  assert.match(md, /68%/);
  assert.match(md, /3h/);
  assert.match(md, /TaskFlow Kanban/);
  assert.match(md, /https:\/\/github\.com\/aarav\/taskflow/);
});

test('buildOutreachPitch injects verified skill names and top shipped project link', () => {
  const pitch = buildOutreachPitch({
    profile: sampleProfile,
    roleTitle: 'Full Stack Developer',
    readinessScore: 68,
    skills: sampleSkills,
    projects: sampleProjects,
  });
  assert.match(pitch, /Aarav Sharma/);
  assert.match(pitch, /React & Next\.js/);
  assert.match(pitch, /TaskFlow Kanban/);
  assert.match(pitch, /https:\/\/github\.com\/aarav\/taskflow/);
});
