import type { SkillProofLevel } from '../types/career.ts';

export interface SharedPassportSkill {
  n: string;
  w: number;
  p: SkillProofLevel;
}

export interface SharedPassportProject {
  t: string;
  u: string;
}

export interface SharedPassportPayload {
  v: 1;
  name: string;
  edu: string;
  role: string;
  score: number;
  effort: number;
  hours: number;
  skills: SharedPassportSkill[];
  projects: SharedPassportProject[];
  ts: string;
}

const VALID_PROOF = new Set<SkillProofLevel>(['none', 'claimed', 'quiz_verified', 'project_backed']);

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/');
  const mod = padded.length % 4;
  const b64 = mod ? padded + '='.repeat(4 - mod) : padded;
  if (typeof atob === 'function') {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(b64, 'base64').toString('utf-8');
}

function safeHttpsUrl(url: string): string {
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function encodePassportPayload(payload: Omit<SharedPassportPayload, 'v'>): string {
  const clean: SharedPassportPayload = {
    v: 1,
    name: payload.name.trim().slice(0, 80) || 'Compass Student',
    edu: payload.edu.trim().slice(0, 80),
    role: payload.role.trim().slice(0, 80) || 'Target Career Track',
    score: Math.max(0, Math.min(100, Math.round(payload.score))),
    effort: Math.max(0, Math.min(100, Math.round(payload.effort))),
    hours: Math.max(0, Math.min(10000, Number(payload.hours.toFixed(1)))),
    skills: payload.skills.slice(0, 12).map((s) => ({
      n: s.n.trim().slice(0, 60),
      w: Math.max(0, Math.min(100, Math.round(s.w))),
      p: VALID_PROOF.has(s.p) ? s.p : 'none',
    })),
    projects: payload.projects
      .slice(0, 10)
      .map((p) => ({ t: p.t.trim().slice(0, 80), u: safeHttpsUrl(p.u) }))
      .filter((p) => p.t && p.u),
    ts: payload.ts.slice(0, 32),
  };
  return toBase64Url(JSON.stringify(clean));
}

export function decodePassportPayload(token: string | null | undefined): SharedPassportPayload | null {
  if (!token || typeof token !== 'string' || token.length > 6000) return null;
  if (!/^[A-Za-z0-9\-_]+$/.test(token)) return null;

  try {
    const raw = JSON.parse(fromBase64Url(token)) as Partial<SharedPassportPayload>;
    if (!raw || raw.v !== 1 || typeof raw.name !== 'string' || typeof raw.role !== 'string') {
      return null;
    }
    const skills = Array.isArray(raw.skills)
      ? raw.skills
          .slice(0, 12)
          .filter((s) => s && typeof s.n === 'string' && typeof s.w === 'number' && typeof s.p === 'string')
          .map((s) => ({
            n: s.n.trim().slice(0, 60),
            w: Math.max(0, Math.min(100, Math.round(s.w))),
            p: VALID_PROOF.has(s.p as SkillProofLevel) ? (s.p as SkillProofLevel) : 'none',
          }))
      : [];

    const projects = Array.isArray(raw.projects)
      ? raw.projects
          .slice(0, 10)
          .filter((p) => p && typeof p.t === 'string' && typeof p.u === 'string')
          .map((p) => ({ t: p.t.trim().slice(0, 80), u: safeHttpsUrl(p.u) }))
          .filter((p) => p.t && p.u)
      : [];

    return {
      v: 1,
      name: raw.name.trim().slice(0, 80) || 'Compass Student',
      edu: typeof raw.edu === 'string' ? raw.edu.trim().slice(0, 80) : '',
      role: raw.role.trim().slice(0, 80) || 'Target Career Track',
      score: typeof raw.score === 'number' ? Math.max(0, Math.min(100, Math.round(raw.score))) : 0,
      effort: typeof raw.effort === 'number' ? Math.max(0, Math.min(100, Math.round(raw.effort))) : 0,
      hours: typeof raw.hours === 'number' && Number.isFinite(raw.hours) ? Math.max(0, Math.min(10000, raw.hours)) : 0,
      skills,
      projects,
      ts: typeof raw.ts === 'string' ? raw.ts.slice(0, 32) : '',
    };
  } catch {
    return null;
  }
}
