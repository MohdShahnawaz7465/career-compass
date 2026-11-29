import { NextRequest, NextResponse } from 'next/server';

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY?.trim();
  if (!url || !key || url.includes('your_supabase')) return null;
  return { url, key };
}

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get('email')?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: 'Email required' }, { status: 400 });
  }

  const cfg = getSupabaseConfig();
  if (!cfg) {
    return NextResponse.json({ cloudEnabled: false, state: null });
  }

  try {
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
      return NextResponse.json({ cloudEnabled: true, state: null });
    }
    const rows = await res.json();
    return NextResponse.json({
      cloudEnabled: true,
      state: rows?.[0]?.state || null,
    });
  } catch {
    return NextResponse.json({ cloudEnabled: false, state: null });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { email, state } = await req.json();
    const cleanEmail = email?.trim().toLowerCase();
    if (!cleanEmail || !state) {
      return NextResponse.json({ error: 'Email and state required' }, { status: 400 });
    }

    const cfg = getSupabaseConfig();
    if (!cfg) {
      return NextResponse.json({ cloudEnabled: false, saved: false });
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
        state,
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
