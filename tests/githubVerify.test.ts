import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRepoQuality, parseGithubRepoUrl } from '../src/lib/githubVerify.ts';

test('parseGithubRepoUrl accepts valid repos and rejects non-repo or non-GitHub URLs', () => {
  assert.deepEqual(parseGithubRepoUrl('https://github.com/MohdShahnawaz7465/career-compass.git'), {
    owner: 'MohdShahnawaz7465',
    repo: 'career-compass',
    canonicalUrl: 'https://github.com/MohdShahnawaz7465/career-compass',
  });
  assert.equal(parseGithubRepoUrl('https://example.com/owner/repo'), null);
  assert.equal(parseGithubRepoUrl('https://github.com/topics/react'), null);
  assert.equal(parseGithubRepoUrl('https://github.com/only-owner'), null);
  assert.equal(parseGithubRepoUrl('javascript:alert(1)'), null);
});

test('evaluateRepoQuality flags empty repos, missing READMEs, and stack mismatch', () => {
  const good = evaluateRepoQuality({
    sizeKb: 120,
    hasReadme: true,
    isArchived: false,
    languages: ['TypeScript', 'CSS'],
    expectedStack: ['TypeScript', 'Next.js'],
  });
  assert.equal(good.verified, true);
  assert.equal(good.warnings.length, 0);

  const empty = evaluateRepoQuality({
    sizeKb: 0,
    hasReadme: false,
    isArchived: true,
    languages: ['Java'],
    expectedStack: ['Python'],
  });
  assert.equal(empty.verified, false);
  assert.ok(empty.warnings.length >= 3);
});
