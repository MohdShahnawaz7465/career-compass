import assert from 'node:assert/strict';
import test from 'node:test';
import { decodePassportPayload, encodePassportPayload } from '../src/lib/passportShare.ts';

test('encodePassportPayload and decodePassportPayload round-trip cleanly', () => {
  const token = encodePassportPayload({
    name: 'Aarav Sharma',
    edu: 'B.Tech CS 2nd Year',
    role: 'Full Stack Developer',
    score: 64,
    effort: 50,
    hours: 12.5,
    skills: [
      { n: 'HTML, CSS & JS', w: 20, p: 'project_backed' },
      { n: 'React & Next.js', w: 25, p: 'quiz_verified' },
    ],
    projects: [
      { t: 'Portfolio App', u: 'https://github.com/example/portfolio' },
      { t: 'Bad Scheme', u: 'javascript:alert(1)' },
    ],
    ts: '2026-12-31',
  });

  const decoded = decodePassportPayload(token);
  assert.ok(decoded);
  assert.equal(decoded.name, 'Aarav Sharma');
  assert.equal(decoded.score, 64);
  assert.equal(decoded.skills.length, 2);
  assert.equal(decoded.projects.length, 1);
  assert.equal(decoded.projects[0].u, 'https://github.com/example/portfolio');
});

test('decodePassportPayload rejects invalid or oversized tokens safely', () => {
  assert.equal(decodePassportPayload(''), null);
  assert.equal(decodePassportPayload('not valid base64!!'), null);
  assert.equal(decodePassportPayload('a'.repeat(7000)), null);
});
