# Security Policy

## Reporting a Vulnerability

Please **do not** open a public issue for security vulnerabilities (authentication bypass, PIN cracking, RLS misconfiguration, XSS, or quota abuse). Report privately via GitHub Security Advisories or contact the maintainer directly.

## Security Safeguards

- **Supabase Row Level Security (RLS):** `student_profiles` stays RLS-enabled; only the server-only `SUPABASE_SERVICE_ROLE_KEY` accesses it from `src/app/api/profile/route.ts`.
- **PIN Protection:** Submitted strictly via `POST` JSON body (never URL query strings), hashed with per-user random salt + `scryptSync`, verified using `crypto.timingSafeEqual`, and never persisted in `localStorage` (tab-scoped `sessionStorage` only). Legacy SHA-256 hashes auto-upgrade to `scrypt` on verified sign-in.
- **Rate Limiting:** Per-email PIN lockout (5 wrong attempts / 10 min) and per-IP sliding-window limit on `/api/ai/*` (30 req/min).
- **Input Validation & Bounds:** All AI routes validate inputs with Zod (`src/lib/validation.ts`), cap text lengths, delimit untrusted prompt input, and cap `/api/ai/parse-resume` uploads at 5 MB (`.pdf`/`.txt`/`.md`).
- **HTTP Security Headers:** `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, and `Permissions-Policy` configured in `next.config.ts`.
