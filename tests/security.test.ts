import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SlidingWindowRateLimiter,
  hashPinScrypt,
  isValidEmail,
  isValidPin,
  legacySha256Hash,
  sanitizeForPrompt,
  verifyPin,
} from '../src/lib/security.ts';

test('hashPinScrypt produces salted scrypt hash verified cleanly', () => {
  const h1 = hashPinScrypt('4829');
  const h2 = hashPinScrypt('4829');
  assert.ok(h1.startsWith('scrypt$'));
  assert.notEqual(h1, h2, 'each hash must use a unique random salt');

  assert.deepEqual(verifyPin('a@b.edu', '4829', h1), { valid: true, needsUpgrade: false });
  assert.deepEqual(verifyPin('a@b.edu', '0000', h1), { valid: false, needsUpgrade: false });
});

test('verifyPin supports legacy SHA-256 and signals upgrade', () => {
  const legacy = legacySha256Hash('student@college.edu', '1234');
  assert.deepEqual(verifyPin('student@college.edu', '1234', legacy), {
    valid: true,
    needsUpgrade: true,
  });
  assert.deepEqual(verifyPin('student@college.edu', '9999', legacy), {
    valid: false,
    needsUpgrade: false,
  });
  assert.deepEqual(verifyPin('student@college.edu', '1234', undefined), {
    valid: false,
    needsUpgrade: false,
  });
});

test('email, PIN, and prompt sanitization helpers', () => {
  assert.equal(isValidEmail('aarav@college.edu'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidPin('1234'), true);
  assert.equal(isValidPin('12'), false);
  assert.equal(isValidPin('12 34'), false);
  assert.equal(sanitizeForPrompt('hello\x00\x07   world', 5), 'hello');
});

test('SlidingWindowRateLimiter isolates keys and supports failure lockouts', () => {
  const lim = new SlidingWindowRateLimiter(2, 60_000);
  lim.recordFailure('pin:a@x.edu', 1000);
  assert.equal(lim.isBlocked('pin:a@x.edu', 2000).blocked, false);
  lim.recordFailure('pin:a@x.edu', 3000);
  assert.equal(lim.isBlocked('pin:a@x.edu', 4000).blocked, true);
  assert.equal(lim.isBlocked('pin:b@x.edu', 4000).blocked, false);

  lim.clearKey('pin:a@x.edu');
  assert.equal(lim.isBlocked('pin:a@x.edu', 5000).blocked, false);
});
