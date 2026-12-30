import { NextRequest, NextResponse } from 'next/server';
import {
  hashPinScrypt,
  isValidEmail,
  isValidPin,
  pinRateLimiter,
  verifyPin,
} from '@/lib/security';
import { MAX_PROFILE_STATE_BYTES, ProfileActionSchema } from '@/lib/validation';

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key || url.includes('your_supabase')) return null;
  return { url, key };
}

async function fetchStoredState(cfg: { url: string; key: string }, email: string) {
  const res = await fetch(
    `${cfg.url}/rest/v1/student_profiles?email=eq.${encodeURIComponent(email)}&select=state`,
    {
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
      },
      cache: 'no-store',
    }
  );
  if (!res.ok) {
    console.error('[profile] Supabase fetch failed:', res.status);
    return null;
  }
  const rows = await res.json();
  return (rows?.[0]?.state as Record<string, unknown>) || null;
}

async function upsertStoredState(
  cfg: { url: string; key: string },
  email: string,
  state: Record<string, unknown>,
  pinHash: string
): Promise<boolean> {
  const res = await fetch(`${cfg.url}/rest/v1/student_profiles?on_conflict=email`, {
    method: 'POST',
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      email,
      state: { ...state, _pinHash: pinHash },
      updated_at: new Date().toISOString(),
    }),
  });
  if (!res.ok) {
    console.error('[profile] Supabase upsert failed:', res.status);
  }
  return res.ok;
}

/** Disallow PINs in URL query strings to prevent log/proxy/history leakage. */
export async function GET() {
  return NextResponse.json(
    { error: 'Use POST /api/profile with { action: "load" | "save", email, pin }.' },
    { status: 405, headers: { Allow: 'POST' } }
  );
}

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = ProfileActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Enter a valid email and a 4–12 character PIN (no spaces).' },
      { status: 400 }
    );
  }

  const { action, email, pin, state } = parsed.data;
  if (!isValidEmail(email) || !isValidPin(pin)) {
    return NextResponse.json(
      { error: 'Enter a valid email and a 4–12 character PIN (no spaces).' },
      { status: 400 }
    );
  }

  const rateKey = `pin:${email}`;
  const rate = pinRateLimiter.isBlocked(rateKey);
  if (rate.blocked) {
    const mins = Math.max(1, Math.ceil(rate.retryAfterSec / 60));
    return NextResponse.json(
      { cloudEnabled: true, error: `Too many wrong PIN attempts. Try again in ${mins} min.` },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  const cfg = getSupabaseConfig();
  if (!cfg) {
    return NextResponse.json({ cloudEnabled: false, state: null, saved: false });
  }

  try {
    const existing = await fetchStoredState(cfg, email);

    if (action === 'load') {
      if (!existing) {
        return NextResponse.json({ cloudEnabled: true, state: null });
      }
      const expectedHash = existing._pinHash as string | undefined;
      if (!expectedHash) {
        return NextResponse.json(
          { cloudEnabled: true, error: 'Legacy profile is missing a PIN hash and cannot be accessed.' },
          { status: 403 }
        );
      }

      const check = verifyPin(email, pin, expectedHash);
      if (!check.valid) {
        pinRateLimiter.recordFailure(rateKey);
        return NextResponse.json(
          { cloudEnabled: true, error: 'Incorrect PIN for this account.' },
          { status: 401 }
        );
      }

      // Reset lockout counter for this account only after verified login
      pinRateLimiter.clearKey(rateKey);

      const safeState = { ...existing };
      delete safeState._pinHash;

      // Seamlessly upgrade legacy SHA-256 hashes to salted scrypt
      if (check.needsUpgrade) {
        await upsertStoredState(cfg, email, safeState, hashPinScrypt(pin));
      }

      return NextResponse.json({ cloudEnabled: true, state: safeState });
    }

    // action === 'save'
    if (!state) {
      return NextResponse.json({ error: 'Profile state payload is required.' }, { status: 400 });
    }
    const serialized = JSON.stringify(state);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_PROFILE_STATE_BYTES) {
      return NextResponse.json(
        { error: 'Profile state exceeds maximum allowed size (256 KB).' },
        { status: 413 }
      );
    }

    if (existing) {
      const expectedHash = existing._pinHash as string | undefined;
      if (!expectedHash) {
        return NextResponse.json(
          { cloudEnabled: true, saved: false, error: 'Legacy profile cannot be overwritten without PIN migration.' },
          { status: 403 }
        );
      }
      const check = verifyPin(email, pin, expectedHash);
      if (!check.valid) {
        pinRateLimiter.recordFailure(rateKey);
        return NextResponse.json(
          { cloudEnabled: true, saved: false, error: 'Incorrect PIN — cannot overwrite existing profile.' },
          { status: 401 }
        );
      }
      pinRateLimiter.clearKey(rateKey);
    }

    const sanitizedState = { ...state };
    delete sanitizedState._pinHash;

    const saved = await upsertStoredState(cfg, email, sanitizedState, hashPinScrypt(pin));
    return NextResponse.json({ cloudEnabled: true, saved });
  } catch (err) {
    console.error('[profile] Unexpected error:', err);
    return NextResponse.json(
      { cloudEnabled: false, state: null, saved: false, error: 'Cloud sync temporarily unavailable.' },
      { status: 500 }
    );
  }
}
