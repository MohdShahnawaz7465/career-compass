import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY?.trim();
  if (!url || !key || url.includes('your_supabase')) return null;
  return { url, key };
}

function hashPin(email: string, pin: string): string {
  return createHash('sha256').update(`${email}:${pin.trim()}`).digest('hex');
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
  if (!res.ok) return null;
  const rows = await res.json();
  return (rows?.[0]?.state as Record<string, unknown>) || null;
}

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get('email')?.trim().toLowerCase();
  const pin = req.nextUrl.searchParams.get('pin')?.trim() || '';

  if (!email || !pin) {
    return NextResponse.json(
      { error: 'Email and 4-digit PIN are required' },
      { status: 400 }
    );
  }

  const cfg = getSupabaseConfig();
  if (!cfg) {
    return NextResponse.json({ cloudEnabled: false, state: null });
  }

  try {
    const stored = await fetchStoredState(cfg, email);
    if (!stored) {
      return NextResponse.json({ cloudEnabled: true, state: null });
    }

    const expectedHash = stored._pinHash as string | undefined;
    if (expectedHash && expectedHash !== hashPin(email, pin)) {
      return NextResponse.json(
        { cloudEnabled: true, error: 'Incorrect PIN for this account.' },
        { status: 401 }
      );
    }

    const safeState = { ...stored };
    delete safeState._pinHash;
    return NextResponse.json({
      cloudEnabled: true,
      state: safeState,
    });
  } catch {
    return NextResponse.json({ cloudEnabled: false, state: null });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { email, pin, state } = await req.json();
    const cleanEmail = email?.trim().toLowerCase();
    const cleanPin = pin?.trim() || '';

    if (!cleanEmail || !cleanPin || !state) {
      return NextResponse.json(
        { error: 'Email, PIN, and state are required' },
        { status: 400 }
      );
    }

    const cfg = getSupabaseConfig();
    if (!cfg) {
      return NextResponse.json({ cloudEnabled: false, saved: false });
    }

    const incomingHash = hashPin(cleanEmail, cleanPin);
    const existing = await fetchStoredState(cfg, cleanEmail);
    if (existing?._pinHash && existing._pinHash !== incomingHash) {
      return NextResponse.json(
        { cloudEnabled: true, saved: false, error: 'Incorrect PIN — cannot overwrite existing profile.' },
        { status: 401 }
      );
    }

    const res = await fetch(`${cfg.url}/rest/v1/student_profiles?on_conflict=email`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        email: cleanEmail,
        state: { ...state, _pinHash: incomingHash },
        updated_at: new Date().toISOString(),
      }),
    });

    const detail = res.ok ? null : await res.text();
    return NextResponse.json({
      cloudEnabled: true,
      saved: res.ok,
      detail,
    });
  } catch {
    return NextResponse.json({ cloudEnabled: false, saved: false });
  }
}
