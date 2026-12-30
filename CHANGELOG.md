# Changelog

All notable changes to Compass (`career-compass`) are documented in this file.

## [0.3.0] - 2026-12-30

### Added — Multi-Domain Depth (Tier 3)
- Expanded career tracks from 9 to **13 balanced tracks** across Engineering/Hardware, Healthcare/Pharma, Business/Finance/Marketing, and Design: added **Financial Analyst & Consulting**, **Clinical Research & Pharma Ops**, **Digital Marketing & Growth**, and **Embedded Systems & CAD Engineer** (each with 5 weighted skills summing to 100, 10 curated learning links, 10-question diagnostic bank, 3 tiered projects with deliverables, interview guides, and job boards).
- Added **domain-native interactive Step 2 Test Drive mini-labs** (`src/components/InteractiveTestDrive.tsx` + `src/lib/domainLabs.ts`):
  - **Unit Economics & LTV:CAC Sandbox** for Business, Finance, and Marketing tracks.
  - **Live WCAG Contrast & Readability Lab** for UI/UX Design.
  - **Clinical Screening Threshold Simulator** (Sensitivity / Specificity / PPV confusion matrix) for Healthcare & Pharma.
- Added **`GET /api/jobs?roleId=...`** public live remote job feed route (Remotive primary + Arbeitnow fallback, 15-min TTL cache, rate limiting, HTML snippet stripping, honest offline fallback badge).
- Added **Spaced-Repetition Review Queue** (`src/lib/reviewQueue.ts` + `src/components/ReviewDeck.tsx`) turning missed quiz questions and interview missing keywords into SM-2-lite flashcards (`Again` / `Good` / `Easy`) inside Steps 3 and 6.

### Added & Upgraded — UI / UX Overhaul
- Added `HeroBanner`, `ToastProvider` (replaces native `alert()`), `ConfirmDialog` (replaces `window.confirm()`), `StepFooterNav`, **Dark Mode toggle**, **English / Hinglish tagline toggle**, completion checkmarks on the stepper, and a clean site footer.
- Added **Shareable Skill Passport** modal (`SkillPassportModal.tsx` + `passportExport.ts`) with Copy Markdown, Download `.md`, and Print / Save PDF (`@media print`).
- Added **Recharts weekly `StudyChart`**, active-day badge, and inline edit/delete on Step 4 study logs.
- Fixed mobile overflow in `AccountModal`, separated full-width `Field / Stream` & `Degree / Year` inputs (`h-[42px]`), neutral grey disabled buttons, icon-only mobile Account/Reset buttons, and `.pdf/.txt/.md` upload validation matching the API.
- Added safe inline markdown rendering (`InlineText.tsx` + `inlineMarkdown.ts`) fixing literal backticks/asterisks in quiz questions, pre-quiz **Start Skill Check** gate, `A–D` / `1–4` / Arrow shortcuts, and **Retake Quiz** without wiping roadmaps.
- Surfaced previously unused `proj.deliverables` checklists, project status toggles, proof URL editing, custom project deletion, `role.interviewResources` guides, **Easy / Medium / Hard** interview difficulty selector, voice answer button, expandable history accordions, **Saved / Applied / Interviewing** job tracker, and copyable **Tailored Cold Email / LinkedIn Intro**.
- Balanced curated learning resources so all **65 skills** across all **13 tracks** have 2 official sources each.
- Added offline `node:test` suites (`tests/inlineMarkdown.test.ts`, `tests/passportExport.test.ts`, `tests/domainLabs.test.ts`, `tests/reviewQueue.test.ts`).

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
