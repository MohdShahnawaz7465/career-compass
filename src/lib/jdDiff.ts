/**
 * Pure helper for highlighting matched vs. missing JD skills and terms.
 * Safe offline helper used inside Step 1 JD Matcher.
 */

export interface JdDiffResult {
  matched: string[];
  missing: string[];
  coveragePercent: number;
  extractedMissingTokens: string[];
}

const STOPWORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'all', 'also', 'and', 'any',
  'are', 'because', 'been', 'before', 'being', 'below', 'between', 'both',
  'build', 'building', 'but', 'can', 'candidate', 'company', 'strong', 'skills',
  'could', 'degree', 'design', 'develop', 'developer', 'development', 'does',
  'doing', 'during', 'each', 'engineer', 'engineering', 'experience', 'for',
  'from', 'full', 'good', 'great', 'have', 'having', 'help', 'here', 'into',
  'job', 'just', 'knowledge', 'like', 'looking', 'make', 'more', 'most', 'must',
  'need', 'new', 'not', 'now', 'only', 'other', 'our', 'out', 'over', 'plus',
  'preferred', 'product', 'proficiency', 'required', 'requirements', 'role',
  'same', 'should', 'software', 'some', 'such', 'team', 'than', 'that', 'the',
  'their', 'them', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
  'time', 'understand', 'understanding', 'using', 'very', 'want', 'well', 'were',
  'what', 'when', 'where', 'which', 'while', 'who', 'will', 'with', 'work',
  'working', 'would', 'year', 'years', 'you', 'your',
]);

function normalize(term: string): string {
  return term.trim().toLowerCase();
}

export function extractMissingKeywordsFromText(
  jdText: string,
  resumeText: string,
  maxItems = 8
): string[] {
  const resumeLower = resumeText.toLowerCase();
  const seen = new Set<string>();
  const freq = new Map<string, number>();
  const label = new Map<string, string>();

  const tokens = jdText.match(/[A-Za-z][A-Za-z0-9+#.-]{2,}/g) || [];
  for (const raw of tokens) {
    const cleaned = raw.replace(/[.,]+$/, '');
    const key = cleaned.toLowerCase();
    if (key.length < 3 || STOPWORDS.has(key)) continue;
    if (resumeLower.includes(key)) {
      seen.add(key);
      continue;
    }
    freq.set(key, (freq.get(key) || 0) + 1);
    if (!label.has(key)) label.set(key, cleaned);
  }

  return Array.from(freq.entries())
    .filter(([key]) => !seen.has(key))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, maxItems)
    .map(([key]) => label.get(key) || key);
}

export function computeJdDiff(args: {
  matchedSkills: string[];
  missingSkills: string[];
  jdText?: string;
  resumeText?: string;
}): JdDiffResult {
  const dedupe = (items: string[]) => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const item of items) {
      const trimmed = item.trim();
      const key = normalize(trimmed);
      if (!trimmed || seen.has(key)) continue;
      seen.add(key);
      out.push(trimmed);
    }
    return out;
  };

  const matched = dedupe(args.matchedSkills);
  const matchedSet = new Set(matched.map(normalize));
  const missing = dedupe(args.missingSkills).filter((item) => !matchedSet.has(normalize(item)));
  const total = matched.length + missing.length;
  const coveragePercent = total === 0 ? 0 : Math.round((matched.length / total) * 100);

  const extractedMissingTokens =
    args.jdText && args.jdText.trim().length > 0
      ? extractMissingKeywordsFromText(args.jdText, `${args.resumeText || ''} ${matched.join(' ')} ${missing.join(' ')}`, 6)
      : [];

  return { matched, missing, coveragePercent, extractedMissingTokens };
}
