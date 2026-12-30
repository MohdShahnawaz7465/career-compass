import { NextRequest, NextResponse } from 'next/server';
import { aiRateLimiter, getClientKey } from '@/lib/security';
import { RoleIdSchema } from '@/lib/validation';
import type { LiveJobListing, RoleId } from '@/types/career';

const ROLE_SEARCH_TERMS: Record<RoleId, string> = {
  fullstack: 'full stack',
  aiml: 'machine learning',
  datascience: 'data scientist',
  backend: 'backend',
  cybersecurity: 'security',
  devops: 'devops',
  embedded_mech: 'embedded',
  medtech: 'healthcare data',
  pharma_clinical: 'clinical research',
  product_analyst: 'product analyst',
  finance_analyst: 'financial analyst',
  digital_marketing: 'marketing',
  uiux: 'ui ux',
};

const CACHE_TTL_MS = 15 * 60 * 1000;
const cache = new Map<string, { expiresAt: number; listings: LiveJobListing[]; source: 'remotive' | 'arbeitnow' }>();

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

function safeUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}

async function fetchFromRemotive(search: string): Promise<LiveJobListing[]> {
  const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(search)}&limit=6`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(6000),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Remotive HTTP ${res.status}`);
  const data = (await res.json()) as {
    jobs?: Array<{
      id: number | string;
      title?: string;
      company_name?: string;
      candidate_required_location?: string;
      category?: string;
      salary?: string;
      publication_date?: string;
      url?: string;
      tags?: string[];
      description?: string;
    }>;
  };
  const jobs = Array.isArray(data.jobs) ? data.jobs : [];
  const results: LiveJobListing[] = [];
  for (const job of jobs.slice(0, 6)) {
    const applyUrl = job.url ? safeUrl(job.url) : null;
    if (!applyUrl || !job.title) continue;
    results.push({
      id: `remotive-${job.id}`,
      title: job.title,
      company: job.company_name || 'Company',
      location: job.candidate_required_location || 'Remote',
      category: job.category || 'General',
      salary: job.salary || undefined,
      publishedAt: job.publication_date
        ? new Date(job.publication_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
        : 'Recent',
      applyUrl,
      tags: Array.isArray(job.tags) ? job.tags.slice(0, 4) : [],
      snippet: job.description ? stripHtml(job.description) : '',
      source: 'remotive',
    });
  }
  return results;
}

async function fetchFromArbeitnow(search: string): Promise<LiveJobListing[]> {
  const res = await fetch('https://www.arbeitnow.com/api/job-board-api', {
    signal: AbortSignal.timeout(6000),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`Arbeitnow HTTP ${res.status}`);
  const data = (await res.json()) as {
    data?: Array<{
      slug?: string;
      title?: string;
      company_name?: string;
      location?: string;
      tags?: string[];
      url?: string;
      created_at?: number;
      description?: string;
    }>;
  };
  const needle = search.toLowerCase();
  const rows = Array.isArray(data.data) ? data.data : [];
  const matched = rows.filter((j) =>
    `${j.title || ''} ${(j.tags || []).join(' ')}`.toLowerCase().includes(needle.split(' ')[0])
  );
  const pool = matched.length ? matched : rows;
  const results: LiveJobListing[] = [];
  for (const job of pool.slice(0, 6)) {
    const applyUrl = job.url ? safeUrl(job.url) : null;
    if (!applyUrl || !job.title) continue;
    results.push({
      id: `arbeitnow-${job.slug || results.length}`,
      title: job.title,
      company: job.company_name || 'Company',
      location: job.location || 'Remote / Europe',
      category: job.tags?.[0] || 'General',
      publishedAt: job.created_at
        ? new Date(job.created_at * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
        : 'Recent',
      applyUrl,
      tags: Array.isArray(job.tags) ? job.tags.slice(0, 4) : [],
      snippet: job.description ? stripHtml(job.description) : '',
      source: 'arbeitnow',
    });
  }
  return results;
}

export async function GET(req: NextRequest) {
  const rate = aiRateLimiter.check(`jobs:${getClientKey(req.headers)}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many job feed requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  const rawRole = req.nextUrl.searchParams.get('roleId') || 'fullstack';
  const parsedRole = RoleIdSchema.safeParse(rawRole);
  if (!parsedRole.success) {
    return NextResponse.json({ error: 'Unknown roleId parameter.' }, { status: 400 });
  }
  const roleId = parsedRole.data;
  const cached = cache.get(roleId);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({
      listings: cached.listings,
      isLive: true,
      source: cached.source,
      cached: true,
    });
  }

  const query = ROLE_SEARCH_TERMS[roleId];

  try {
    const listings = await fetchFromRemotive(query);
    if (listings.length > 0) {
      cache.set(roleId, { expiresAt: Date.now() + CACHE_TTL_MS, listings, source: 'remotive' });
      return NextResponse.json({ listings, isLive: true, source: 'remotive', cached: false });
    }
  } catch (err) {
    console.warn('[api/jobs] Remotive fetch failed, trying Arbeitnow:', err);
  }

  try {
    const listings = await fetchFromArbeitnow(query);
    if (listings.length > 0) {
      cache.set(roleId, { expiresAt: Date.now() + CACHE_TTL_MS, listings, source: 'arbeitnow' });
      return NextResponse.json({ listings, isLive: true, source: 'arbeitnow', cached: false });
    }
  } catch (err) {
    console.warn('[api/jobs] Arbeitnow fetch failed:', err);
  }

  return NextResponse.json({
    listings: [],
    isLive: false,
    source: 'fallback',
    cached: false,
    message: 'Live remote job feeds are unavailable right now — use the curated search links below.',
  });
}
