export interface ParsedGithubRepo {
  owner: string;
  repo: string;
  canonicalUrl: string;
}

export interface GithubVerifyResult {
  verified: boolean;
  isGithubUrl: boolean;
  repo?: string;
  description?: string | null;
  stars?: number;
  forks?: number;
  language?: string | null;
  languages?: string[];
  hasReadme?: boolean;
  sizeKb?: number;
  pushedAt?: string | null;
  isArchived?: boolean;
  warnings: string[];
  error?: string;
}

const SEGMENT_RE = /^[A-Za-z0-9_.-]{1,100}$/;

/**
 * Strictly parses a public GitHub repository URL into owner/repo segments.
 * Rejects non-GitHub hosts, trailing traversal segments, and malformed paths.
 */
export function parseGithubRepoUrl(raw: string): ParsedGithubRepo | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') return null;
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');
    if (!SEGMENT_RE.test(owner) || !SEGMENT_RE.test(repo)) return null;
    if (owner === '.' || owner === '..' || repo === '.' || repo === '..') return null;
    // Block non-repo GitHub sections
    if (['topics', 'orgs', 'features', 'explore', 'settings', 'marketplace'].includes(owner.toLowerCase())) {
      return null;
    }
    return {
      owner,
      repo,
      canonicalUrl: `https://github.com/${owner}/${repo}`,
    };
  } catch {
    return null;
  }
}

export function evaluateRepoQuality(meta: {
  sizeKb: number;
  hasReadme: boolean;
  isArchived: boolean;
  languages: string[];
  expectedStack?: string[];
}): { verified: boolean; warnings: string[] } {
  const warnings: string[] = [];
  if (meta.sizeKb <= 1) warnings.push('Repository appears empty or nearly empty.');
  if (!meta.hasReadme) warnings.push('Add a clear README.md explaining what you built and how to run it.');
  if (meta.isArchived) warnings.push('This repository is archived.');

  if (meta.expectedStack && meta.expectedStack.length > 0 && meta.languages.length > 0) {
    const langLower = meta.languages.map((l) => l.toLowerCase()).join(' ');
    const matched = meta.expectedStack.some((item) => {
      const token = item.toLowerCase().split(/[\s/&]+/)[0];
      return token.length >= 2 && langLower.includes(token);
    });
    if (!matched) {
      warnings.push(
        `Detected languages (${meta.languages.slice(0, 3).join(', ')}) do not explicitly mention your project stack — totally fine for docs/design repos, otherwise double-check the repo link.`
      );
    }
  }

  return {
    verified: meta.sizeKb > 1,
    warnings,
  };
}
