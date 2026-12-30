# Changelog

All notable changes to Compass (`career-compass`) are documented in this file.

## [0.2.0] - 2026-12-30

### Security & Reliability
- Fixed `README.md` Supabase setup SQL to **keep Row Level Security enabled** with server-only `SUPABASE_SERVICE_ROLE_KEY` (replacing the outdated `disable row level security` snippet).
- Switched cloud profile loading from `GET /api/profile?email=&pin=` to `POST /api/profile` so PINs never appear in URLs, server logs, or browser history.
- Upgraded PIN hashing from SHA-256 to per-user random-salted **`scryptSync`** with **`timingSafeEqual`** (auto-migrating legacy SHA-256 profiles on verified sign-in).
- Removed plaintext PIN storage from `localStorage` (`AccountModal.tsx` uses tab-scoped `sessionStorage` and purges any legacy `unsaid-active-pin` key).
- Blocked legacy profile takeover when `_pinHash` is absent (`403`), enforced 256 KB state cap (`413`), and stopped returning raw Supabase error details.
- Fixed per-email PIN lockout reset (no longer clears other emails' attempts) and fixed `AccountModal` handling of `429`/`403`/`400` responses.
- Added shared Zod input schemas (`src/lib/validation.ts`), prompt-input sanitization, and per-IP rate limiting (`30 req/min`) across all 7 `/api/ai/*` routes.
- Added 5 MB upload cap and `.pdf`/`.txt`/`.md` allowlist on `/api/ai/parse-resume`.
- Added HTTP security headers in `next.config.ts` (allowing `microphone=(self)` for Web Speech voice Teach It Back).

### Fixed
- `POST /api/ai/discover` JD prompt now lists all 9 career tracks (previously omitted 5 roles).
- `POST /api/ai/projects` now filters returned `skillsTargeted` IDs against `role.skills` so Readiness Score upgrades stay reliable.
- `POST /api/ai/interview` now indexes `FALLBACK_QUESTIONS[role.id]` safely.
- Added server-side `console.warn`/`console.error` logging on Gemini/Supabase failures.
- Added `GEMINI_MODEL` env var override in `src/lib/ai.ts`.

### Added & Cleaned
- Added MIT `LICENSE`, `.gitattributes`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, PR/issue templates, and GitHub Actions CI (`lint`, `typecheck`, `test`, `build`).
- Added offline `node:test` suites (`tests/scoring.test.ts`, `tests/security.test.ts`, `tests/validation.test.ts`).
- Added `src/app/error.tsx`, `src/app/not-found.tsx`, Open Graph/Twitter metadata, `AccountModal` ARIA + Escape close, `Step5Projects` error banner, and Reset confirmation dialog.
- Renamed `Step5Interview.tsx` → `Step6Interview.tsx` and `Step6Jobs.tsx` → `Step7Jobs.tsx`.
- Removed 5 unused `create-next-app` starter SVGs from `public/`.

## [0.1.0] - 2026-11-29
- Initial hackathon release for UnsaidTalks Hackathon.
