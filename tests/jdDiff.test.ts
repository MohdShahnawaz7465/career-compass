import assert from 'node:assert/strict';
import test from 'node:test';
import { computeJdDiff, extractMissingKeywordsFromText } from '../src/lib/jdDiff.ts';

test('computeJdDiff deduplicates, removes overlap, and computes coverage', () => {
  const res = computeJdDiff({
    matchedSkills: ['React', 'react', 'TypeScript'],
    missingSkills: ['React', 'Docker', 'docker', 'Kubernetes'],
    jdText: 'Seeking developer skilled in React, TypeScript, Docker, Kubernetes, GraphQL, GraphQL, Redis',
    resumeText: 'Experienced with React and TypeScript web apps.',
  });
  assert.deepEqual(res.matched, ['React', 'TypeScript']);
  assert.deepEqual(res.missing, ['Docker', 'Kubernetes']);
  assert.equal(res.coveragePercent, 50);
  assert.ok(res.extractedMissingTokens.includes('GraphQL'));
  assert.ok(!res.extractedMissingTokens.includes('React'));
  assert.ok(!res.extractedMissingTokens.includes('Docker'));
});

test('extractMissingKeywordsFromText ignores stopwords and ranks frequency', () => {
  const tokens = extractMissingKeywordsFromText(
    'We need Terraform, Terraform, Ansible, Python and strong teamwork experience.',
    'Proficient in Python scripting.',
    5
  );
  assert.equal(tokens[0], 'Terraform');
  assert.ok(tokens.includes('Ansible'));
  assert.ok(!tokens.includes('Python'));
  assert.ok(!tokens.includes('experience'));
});
