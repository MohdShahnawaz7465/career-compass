import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AuditRequestSchema,
  DiscoverRequestSchema,
  ExplainRequestSchema,
  InterviewRequestSchema,
  ProfileActionSchema,
  ROLE_IDS,
  RoadmapRequestSchema,
} from '../src/lib/validation.ts';

test('ROLE_IDS contains all 13 balanced tracks', () => {
  assert.equal(ROLE_IDS.length, 13);
  assert.ok(ROLE_IDS.includes('cybersecurity'));
  assert.ok(ROLE_IDS.includes('medtech'));
  assert.ok(ROLE_IDS.includes('uiux'));
  assert.ok(ROLE_IDS.includes('finance_analyst'));
  assert.ok(ROLE_IDS.includes('pharma_clinical'));
  assert.ok(ROLE_IDS.includes('digital_marketing'));
  assert.ok(ROLE_IDS.includes('embedded_mech'));
});

test('Zod request schemas enforce length caps and enum bounds', () => {
  assert.equal(AuditRequestSchema.safeParse({ resumeText: '' }).success, false);
  assert.equal(AuditRequestSchema.safeParse({ resumeText: 'a'.repeat(12001) }).success, false);
  assert.equal(AuditRequestSchema.safeParse({ resumeText: 'Built React & FastAPI apps' }).success, true);

  assert.equal(DiscoverRequestSchema.safeParse({ mode: 'jd', jdText: 'SQL analyst role' }).success, true);
  assert.equal(ExplainRequestSchema.safeParse({ skillName: 'SQL', explanation: 'Short valid note.' }).success, true);

  assert.equal(InterviewRequestSchema.safeParse({ roleId: 'unknown_role' }).success, false);
  assert.equal(InterviewRequestSchema.safeParse({ roleId: 'devops', action: 'question' }).success, true);
  assert.equal(InterviewRequestSchema.safeParse({ roleId: 'devops', difficulty: 'hard' }).success, true);
  assert.equal(InterviewRequestSchema.safeParse({ roleId: 'devops', difficulty: 'impossible' }).success, false);

  assert.equal(RoadmapRequestSchema.safeParse({ weeklyHours: 100 }).success, false);
  assert.equal(RoadmapRequestSchema.safeParse({ weeklyHours: 10, targetWeeks: 12 }).success, true);

  assert.equal(
    ProfileActionSchema.safeParse({ action: 'load', email: 'student@college.edu', pin: '1234' }).success,
    true
  );
  assert.equal(
    ProfileActionSchema.safeParse({ action: 'load', email: 'bad-email', pin: '1234' }).success,
    false
  );
  assert.equal(
    ProfileActionSchema.safeParse({ action: 'load', email: 'student@college.edu', pin: '12' }).success,
    false
  );
});
