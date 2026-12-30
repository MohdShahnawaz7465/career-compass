import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'crypto';

const SCRYPT_PREFIX = 'scrypt';
const SCRYPT_KEY_LEN = 64;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LEGACY_SHA256_RE = /^[a-f0-9]{64}$/;

/** Validates basic email syntax and length. */
export function isValidEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return clean.length >= 5 && clean.length <= 254 && EMAIL_RE.test(clean);
}

/** Validates student PIN length (4 to 12 non-whitespace characters). */
export function isValidPin(pin: string): boolean {
  const clean = pin.trim();
  return clean.length >= 4 && clean.length <= 12 && !/\s/.test(clean);
}

/** Hashes a PIN using per-user random salt + scrypt (resistant to offline cracking). */
export function hashPinScrypt(pin: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(pin.trim(), salt, SCRYPT_KEY_LEN).toString('hex');
  return `${SCRYPT_PREFIX}$${salt}$${derived}`;
}

/** Legacy SHA-256 hash check kept only to migrate existing student profiles seamlessly. */
export function legacySha256Hash(email: string, pin: string): string {
  return createHash('sha256')
    .update(`${email.trim().toLowerCase()}:${pin.trim()}`)
    .digest('hex');
}

function safeHexEqual(aHex: string, bHex: string): boolean {
  if (aHex.length !== bHex.length) return false;
  const aBuf = Buffer.from(aHex, 'hex');
  const bBuf = Buffer.from(bHex, 'hex');
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

/**
 * Verifies a submitted PIN against either a modern scrypt hash or a legacy SHA-256 hash.
 * Returns { valid, needsUpgrade }.
 */
export function verifyPin(
  email: string,
  pin: string,
  storedHash: string | undefined | null
): { valid: boolean; needsUpgrade: boolean } {
  if (!storedHash || typeof storedHash !== 'string') {
    return { valid: false, needsUpgrade: false };
  }

  if (storedHash.startsWith(`${SCRYPT_PREFIX}$`)) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return { valid: false, needsUpgrade: false };
    const [, salt, expectedHex] = parts;
    const derivedHex = scryptSync(pin.trim(), salt, SCRYPT_KEY_LEN).toString('hex');
    return { valid: safeHexEqual(derivedHex, expectedHex), needsUpgrade: false };
  }

  if (LEGACY_SHA256_RE.test(storedHash)) {
    const expected = legacySha256Hash(email, pin);
    const valid = safeHexEqual(expected, storedHash);
    return { valid, needsUpgrade: valid };
  }

  return { valid: false, needsUpgrade: false };
}

/** Strips control characters and caps length before embedding untrusted text in prompts. */
export function sanitizeForPrompt(text: string, maxLength: number): string {
  return text
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/** Best-effort client IP extraction for per-IP rate limiting. */
export function getClientKey(headers: Headers): string {
  const fwd = headers.get('x-forwarded-for');
  if (fwd) {
    return fwd.split(',')[0].trim() || 'unknown';
  }
  return headers.get('x-real-ip')?.trim() || 'unknown';
}

/**
 * Lightweight bounded in-memory sliding-window rate limiter.
 * Note: Per-instance on serverless platforms; pair with Upstash/Redis for strict global limits.
 */
export class SlidingWindowRateLimiter {
  private hits = new Map<string, number[]>();
  private readonly maxHits: number;
  private readonly windowMs: number;

  constructor(maxHits: number, windowMs: number) {
    this.maxHits = maxHits;
    this.windowMs = windowMs;
  }

  check(key: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) || []).filter((ts) => ts > cutoff);

    if (recent.length >= this.maxHits) {
      this.hits.set(key, recent);
      const retryAfterSec = Math.max(1, Math.ceil((recent[0] + this.windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }

    recent.push(now);
    this.hits.set(key, recent);

    if (this.hits.size > 2000) {
      for (const [k, ts] of this.hits.entries()) {
        if (!ts.length || ts[ts.length - 1] <= cutoff) {
          this.hits.delete(k);
        }
      }
    }

    return { allowed: true, retryAfterSec: 0 };
  }

  reset(): void {
    this.hits.clear();
  }

  /** Checks whether key is currently locked out without consuming a slot. */
  isBlocked(key: string, now = Date.now()): { blocked: boolean; retryAfterSec: number } {
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(key) || []).filter((ts) => ts > cutoff);
    if (recent.length >= this.maxHits) {
      this.hits.set(key, recent);
      const retryAfterSec = Math.max(1, Math.ceil((recent[0] + this.windowMs - now) / 1000));
      return { blocked: true, retryAfterSec };
    }
    if (recent.length === 0) this.hits.delete(key);
    else this.hits.set(key, recent);
    return { blocked: false, retryAfterSec: 0 };
  }

  /** Records a failure hit (e.g. wrong PIN). */
  recordFailure(key: string, now = Date.now()): void {
    this.check(key, now);
  }

  /** Clears failure history for a single key only. */
  clearKey(key: string): void {
    this.hits.delete(key);
  }
}

export const aiRateLimiter = new SlidingWindowRateLimiter(30, 60 * 1000);
export const pinRateLimiter = new SlidingWindowRateLimiter(5, 10 * 60 * 1000);
