import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { aiRateLimiter, getClientKey } from '@/lib/security';
import { evaluateRepoQuality, parseGithubRepoUrl } from '@/lib/githubVerify';

const VerifyRequestSchema = z.object({
  url: z.string().trim().min(1).max(500),
  expectedStack: z.array(z.string().max(60)).max(10).default([]),
});

function githubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'career-compass-verifier',
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function POST(req: NextRequest) {
  const rate = aiRateLimiter.check(`gh:${getClientKey(req.headers)}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many verification requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = VerifyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please provide a valid URL.' }, { status: 400 });
  }

  const repoRef = parseGithubRepoUrl(parsed.data.url);
  if (!repoRef) {
    return NextResponse.json({
      verified: false,
      isGithubUrl: false,
      warnings: ['Not a GitHub repository URL — live repo metadata checks apply to public github.com/owner/repo links.'],
    });
  }

  const apiBase = `https://api.github.com/repos/${encodeURIComponent(repoRef.owner)}/${encodeURIComponent(repoRef.repo)}`;
  const headers = githubHeaders();

  try {
    const [repoRes, langRes, readmeRes] = await Promise.all([
      fetch(apiBase, { headers, signal: AbortSignal.timeout(6000) }),
      fetch(`${apiBase}/languages`, { headers, signal: AbortSignal.timeout(6000) }).catch(() => null),
      fetch(`${apiBase}/readme`, { headers, signal: AbortSignal.timeout(6000) }).catch(() => null),
    ]);

    if (repoRes.status === 404) {
      return NextResponse.json(
        {
          verified: false,
          isGithubUrl: true,
          repo: `${repoRef.owner}/${repoRef.repo}`,
          error: 'GitHub repository not found or is private. Make it public or check the spelling.',
          warnings: [],
        },
        { status: 404 }
      );
    }

    if (!repoRes.ok) {
      return NextResponse.json(
        {
          verified: false,
          isGithubUrl: true,
          repo: `${repoRef.owner}/${repoRef.repo}`,
          error:
            repoRes.status === 403
              ? 'GitHub API rate limit reached — you can still submit your proof link now and re-verify shortly.'
              : `GitHub returned HTTP ${repoRes.status}.`,
          warnings: [],
        },
        { status: 502 }
      );
    }

    const repoData = (await repoRes.json()) as {
      full_name?: string;
      description?: string | null;
      stargazers_count?: number;
      forks_count?: number;
      language?: string | null;
      size?: number;
      pushed_at?: string | null;
      archived?: boolean;
    };

    let languages: string[] = [];
    if (langRes && langRes.ok) {
      const langMap = (await langRes.json()) as Record<string, number>;
      languages = Object.keys(langMap).slice(0, 6);
    } else if (repoData.language) {
      languages = [repoData.language];
    }

    const hasReadme = Boolean(readmeRes && readmeRes.ok);
    const sizeKb = Number(repoData.size || 0);
    const isArchived = Boolean(repoData.archived);
    const check = evaluateRepoQuality({
      sizeKb,
      hasReadme,
      isArchived,
      languages,
      expectedStack: parsed.data.expectedStack,
    });

    return NextResponse.json({
      verified: check.verified,
      isGithubUrl: true,
      repo: repoData.full_name || `${repoRef.owner}/${repoRef.repo}`,
      description: repoData.description || null,
      stars: repoData.stargazers_count ?? 0,
      forks: repoData.forks_count ?? 0,
      language: repoData.language || null,
      languages,
      hasReadme,
      sizeKb,
      pushedAt: repoData.pushed_at || null,
      isArchived,
      warnings: check.warnings,
    });
  } catch (err) {
    console.warn('[api/github/verify] Failed:', err);
    return NextResponse.json(
      {
        verified: false,
        isGithubUrl: true,
        repo: `${repoRef.owner}/${repoRef.repo}`,
        error: 'Could not reach GitHub right now. Try again shortly.',
        warnings: [],
      },
      { status: 502 }
    );
  }
}
