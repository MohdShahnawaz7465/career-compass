<div align="center">

<img src="docs/assets/compass-logo.svg" alt="Compass logo" width="110">

# Compass

**Try karo → Target chuno → Prove karo.**  
*An honest AI-powered career development companion built for the UnsaidTalks Hackathon (29 November 2026).*

<br>

[![CI](https://github.com/MohdShahnawaz7465/career-compass/actions/workflows/ci.yml/badge.svg)](https://github.com/MohdShahnawaz7465/career-compass/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?labelColor=1c1917&style=flat-square)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/MohdShahnawaz7465/career-compass?labelColor=1c1917&color=d97706&style=flat-square)](https://github.com/MohdShahnawaz7465/career-compass/commits)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-d97706?labelColor=1c1917&style=flat-square&logo=nextdotjs&logoColor=faf8f5)](package.json)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-d97706?labelColor=1c1917&style=flat-square&logo=typescript&logoColor=faf8f5)](tsconfig.json)
[![Gemini 3.6 Flash](https://img.shields.io/badge/Gemini-3.6%20Flash-d97706?labelColor=1c1917&style=flat-square&logo=googlegemini&logoColor=faf8f5)](#ai-tools-used--their-contribution)
[![Supabase](https://img.shields.io/badge/Supabase-Cloud%20Sync-10b981?labelColor=1c1917&style=flat-square&logo=supabase&logoColor=faf8f5)](#cloud-sync--persistence)
[![React Flow](https://img.shields.io/badge/React%20Flow-Interactive%20Maps-10b981?labelColor=1c1917&style=flat-square)](#key-features)

[Demo & Video](#demo--working-video) · [Screenshots](#screenshots) · [Problem & Solution](#project-overview--problem-solved) · [How It Works](#how-the-7-step-journey-works) · [AI & Scoring](#ai-tools-used--their-contribution) · [Run Locally](#how-to-run-locally)

</div>

---

## Demo & Working Video

> **Working Demo Video & Live Deployment**
> - **Working Demo Video:** https://youtu.be/ZD1f9yL1vBE
> - **Live Deployed App (Vercel):** https://career-compass-puce-eta.vercel.app/

---

## Screenshots

| Desktop Hero (Light Mode) | Desktop Hero (Dark Mode) |
| :---: | :---: |
| ![Compass desktop hero in light mode](docs/assets/01-hero-desktop.png) | ![Compass desktop hero in dark mode](docs/assets/02-dark-mode.png) |

| Interactive Unit Economics Mini-Lab (Step 2) | Shareable Skill Passport Modal |
| :---: | :---: |
| ![Unit Economics LTV:CAC sandbox in Step 2](docs/assets/03-domain-lab.png) | ![Shareable Skill Passport modal with export buttons](docs/assets/04-skill-passport.png) |

<div align="center">

| Mobile View (`390×844` — Zero Horizontal Overflow) |
| :---: |
| <img src="docs/assets/05-mobile.png" alt="Compass mobile view at 390x844" width="290"> |

</div>

---

## Project Overview & Problem Solved

Students across engineering (`B.Tech`, `MCA`, `BCA`, `M.Tech`), management (`BBA`, `MBA`, `B.Com`, `M.Com`), medical (`MBBS`, `B.Pharma`, `M.Pharma`), and design (`B.Des`) streams face the same three questions:

1. **Where do I stand today?** *(Unstructured resumes and self-guessed skills)*
2. **What does my target role actually require?** *(Generic internet roadmaps don't match individual gaps)*
3. **What should I do next — and is it working?** *(Watching playlists feels productive, but doesn't prove job readiness)*

**Compass** moves a student from career confusion to verified industry readiness without generic advice or fake gamification. Ticking a checklist never inflates your readiness score — **only verified quizzes, concept teach-backs, and real GitHub project links** move your score forward.

<div align="center">
  <img src="docs/assets/journey-loop.svg" alt="Compass 7-step career journey diagram: Onboarding, Test Drive, Skill Check, AI Roadmap, Projects, Interview Coach, and Jobs" width="880">
</div>

---

## How the 7-Step Journey Works

| Step | Screen | What Happens |
| :---: | :--- | :--- |
| **1** | **Onboarding & Audit** | Choose degree/stream, interests, weekly hours, and up to **3 career goals** across **13 tracks** (or pick *"Not sure yet"*). Upload a **PDF/TXT/MD resume** (`unpdf` extracts real text, max 5 MB) or paste a **Job Description (JD)** for an instant coverage bar, color-coded **Matched vs. Missing** skill chips, and extra JD keyword diff. |
| **2** | **Career Test Drive** | Try before you commit with **domain-native mini-labs**: live **Sandpack React editor** (Full Stack), **Unit Economics LTV:CAC sandbox** (Business/Finance/Marketing), **WCAG Contrast Lab** (UI/UX), **Clinical Screening Simulator** (Healthcare/Pharma), plus code/debugging scenarios (AI/ML, Data, Backend, Cybersecurity, DevOps, Embedded & CAD). |
| **3** | **10-Min Skill Check** | Pre-quiz start gate + **10-question timed quiz** (`A–D` / `1–4` / Arrow shortcuts, safe inline code formatting, **Retake Quiz**). Produces **You Have \| Identified Gaps \| To Develop**, **Recharts Skill Radar**, **React Flow Skill Passport**, **Spaced-Repetition Review Queue**, and **exportable Skill Passport** (`.md`/PDF). |
| **4** | **Adaptive AI Roadmap** | Renders a lazy-loaded snake-flow **Interactive Roadmap Flowchart** (`@xyflow/react`), weekly task cards, **Export `.ics`** calendar download (Google/Apple/Outlook), **Before vs. After** Busy-Week Re-Planner, editable **Day/Week Study Log** with a **Recharts weekly chart**, and **Teach It Back** (voice or text). |
| **5** | **Practical Projects** | Tiered projects with **"What to Build" deliverables checklists**, `Not Started / In Progress` toggles, reference repos, proof URL editing, and **"+ Suggest Project for My Gaps"**. Public GitHub links are live-verified via **`POST /api/github/verify`** before unlocking **`Project-Backed (100%)`**. |
| **6** | **AI Mock Interviewer** | **Easy / Medium / Hard** questions tailored to weak skills, **Speak Answer** voice input, expandable history accordions, **Spaced-Repetition Review Queue** for missing keywords, and **Curated Interview Guides & Cheat Sheets**. |
| **7** | **Live Jobs & Tracker** | Fetches **live remote openings** via `GET /api/jobs` (Remotive / Arbeitnow, cached 15 min) alongside **curated job search links** (Unstop, LinkedIn, YC, Wellfound), local **Saved / Applied / Interviewing** filters, and a copyable **Cold Email / LinkedIn Intro**. |

---

## Key Features

### Honest Progress vs. Verified Readiness
Compass strictly separates **effort** from **proof**. Your **Role Readiness Score (0–100%)** is never hallucinated by an LLM — it is computed deterministically from `src/data/roles.json` weights and `src/lib/scoring.ts`:

| Proof Tier | Credit | How You Unlock It |
| :--- | :---: | :--- |
| **Not Verified** | `0%` | Default state for missing skills |
| **Claimed** | `20%` | Detected from uploaded PDF resume or bio |
| **Quiz-Verified** | `60%` | Score `2/2` on that skill's diagnostic questions or pass **Teach It Back** |
| **Project-Backed** | `100%` | Submit a real **GitHub repo or live demo URL** on a project targeting that skill |

### Multi-Field & Multi-Course Support (13 Tracks · 65 Weighted Skills)
* **Engineering, Cloud & Hardware:** Full Stack Developer, AI / ML Engineer, Data Scientist, Backend & Cloud Engineer, Cybersecurity Engineer, DevOps & Cloud Engineer, Embedded Systems & CAD Engineer
* **Medical & Healthcare:** Healthcare & MedTech Analyst, Clinical Research & Pharma Ops
* **Business, Finance & Growth:** Product & Business Analyst, Financial Analyst & Consulting, Digital Marketing & Growth
* **Design & Creative:** UI / UX & Product Designer

### Polish, Accessibility & Retention
* **Hero Banner, Dark Mode & Tagline Toggle:** Optional dark theme and English/Hinglish tagline persisted locally, completion checkmarks on the stepper, bottom `Previous / Next` pagination, toast notifications, and accessible confirmation modals.
* **Shareable Skill Passport & Calendar Export:** Copy a **self-contained read-only Passport URL** (`/passport?d=...`), copy as Markdown, download `.md`, print/save a formatted PDF badge card (`@media print`), or export weekly roadmap phases as an RFC 5545 **`.ics` calendar file** offline.
* **Performance, PWA & Transparency:** Heavy widgets (`Sandpack`, `React Flow`) lazy-load via `next/dynamic` (`ssr: false`). Ships with a PWA manifest (`/manifest.webmanifest`), dynamic `1200×630` Open Graph card (`/opengraph-image`), and dedicated [`/privacy`](src/app/privacy/page.tsx) policy page.
* **Spaced-Repetition Review Queue:** Missed quiz questions and mock-interview missing keywords automatically become SM-2-lite review flashcards (`Again` / `Good` / `Easy`).
* **Study Analytics:** Inline edit/delete on daily study logs visualized in a Recharts weekly bar chart.

### Cloud Sync & Persistence
Progress auto-saves in `localStorage` via Zustand. Signing in with an **Email + 4–12 char PIN** sends credentials strictly via `POST /api/profile` (never in URL query strings), hashes the PIN server-side with **random-salted `scrypt`** (`timingSafeEqual` verification), never persists the plaintext PIN in `localStorage` (tab-scoped `sessionStorage` only), and syncs to an **RLS-protected** Supabase table using the server-only `SUPABASE_SERVICE_ROLE_KEY`.

---

## Tech Stack Used

| Layer | Technologies |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS |
| **AI & Schemas** | Google Gemini (`gemini-3.6-flash`), Vercel AI SDK (`ai`, `@ai-sdk/google`), Zod |
| **Interactive UI** | `@xyflow/react` (React Flow), `@codesandbox/sandpack-react` (Sandpack), `recharts`, `motion`, `lucide-react` |
| **PDF & Voice** | `unpdf` (server-side PDF text extraction), Web Speech API (voice Teach It Back) |
| **State & Cloud** | Zustand (`persist`), Supabase REST API (`student_profiles` table) |

---

## AI Tools Used & Their Contribution

All AI calls use **Google Gemini (`gemini-3.6-flash`)** via the **Vercel AI SDK** (`generateObject`) with strict **Zod** schemas so the UI never breaks on malformed output. Every route also includes a deterministic fallback labeled **`Sample plan (Offline fallback)`**.

| Endpoint | Role in the Platform |
| :--- | :--- |
| `POST /api/ai/parse-resume` | Extracts clean text from uploaded PDFs via `unpdf`, identifies claimed skills, and flags missing project proof |
| `POST /api/ai/audit` | Audits pasted resume/bio text into claimed skills and experience level |
| `POST /api/ai/discover` | Ranks top 3 matching career paths (`discover`) or scores resume-vs-JD fit (`jd`) |
| `POST /api/ai/roadmap` | Builds personalised week-by-week roadmaps (`generate`) and re-balances timelines when hours drop (`replan`) |
| `POST /api/ai/explain` | Grades **Concept Check: Teach It Back** (`/10`), asks a follow-up question, and surfaces re-watch links if `< 6/10` |
| `POST /api/ai/projects` | Generates a custom real-world project tailored specifically to the student's remaining weak skills |
| `POST /api/ai/interview` | Generates `easy` / `medium` / `hard` interview questions and evaluates answers with missing keywords + model answers |
| `GET /api/jobs` | Fetches **live remote openings** from Remotive (primary) / Arbeitnow (fallback), 15-min TTL cache, rate limiting, and honest offline fallback |
| `POST /api/github/verify` | Live-verifies submitted public GitHub repo URLs via GitHub REST API (existence, archived/empty checks, README, stars, forks, languages; optional `GITHUB_TOKEN`) |

---

## Repository Layout

```text
src/
├── app/
│   ├── api/
│   │   ├── ai/            # audit, discover, explain, interview, parse-resume, projects, roadmap
│   │   ├── github/verify/ # Live GitHub REST repo verifier (README, size, stars, languages)
│   │   ├── jobs/          # Public live job feed proxy (Remotive/Arbeitnow, 15m TTL cache)
│   │   └── profile/       # RLS-backed Supabase sync (POST load/save, salted scrypt PIN)
│   ├── error.tsx          # App Router error boundary
│   ├── globals.css        # Light/dark editorial theme, Sandpack polish & @media print CSS
│   ├── layout.tsx         # Root metadata, Open Graph/Twitter tags & typography
│   ├── manifest.ts        # PWA web app manifest (/manifest.webmanifest)
│   ├── not-found.tsx      # 404 page
│   ├── opengraph-image.tsx# Dynamic 1200x630 social preview card (/opengraph-image)
│   ├── page.tsx           # 7-step shell, dark mode, tagline toggle, checkmarks & footer
│   ├── passport/page.tsx  # Read-only shared Skill Passport snapshot viewer (/passport?d=...)
│   └── privacy/page.tsx   # Privacy & Data Policy page (/privacy)
├── components/
│   ├── AccountModal.tsx         # Email + PIN cloud sync modal (mobile-safe, ARIA, Escape)
│   ├── ConfirmDialog.tsx        # Accessible confirmation modal
│   ├── HeroBanner.tsx           # 4-stage landing banner above onboarding
│   ├── InlineText.tsx           # Safe inline `code` / *emphasis* renderer
│   ├── InteractiveTestDrive.tsx # Unit Economics, WCAG Contrast & Clinical Screening labs
│   ├── ReviewDeck.tsx           # SM-2-lite spaced-repetition flashcard deck
│   ├── RoadmapFlowchart.tsx     # Dynamic snake-row/mobile React Flow roadmap
│   ├── SandpackChallenge.tsx    # Lazy-loaded Sandpack live React editor wrapper
│   ├── SkillPassportGraph.tsx   # React Flow live skill proof graph
│   ├── SkillPassportModal.tsx   # Markdown / .md / Print-PDF Skill Passport exporter
│   ├── StepFooterNav.tsx        # Previous / Next bottom step pagination
│   ├── StudyChart.tsx           # Recharts weekly study hours bar chart
│   ├── ToastProvider.tsx        # In-app notification toasts
│   └── Step1Onboarding.tsx ... Step5Projects.tsx, Step6Interview.tsx, Step7Jobs.tsx
├── data/roles.json        # 13 tracks, 65 weighted skills (2 curated links each), 130 Qs
├── lib/
│   ├── ai.ts              # Gemini model initializer (supports GEMINI_MODEL override)
│   ├── domainLabs.ts      # Pure math for Unit Economics, WCAG contrast & screening matrix
│   ├── githubVerify.ts    # GitHub URL parser & repo quality evaluator
│   ├── icsExport.ts       # RFC 5545 .ics roadmap calendar exporter
│   ├── inlineMarkdown.ts  # Safe inline markdown tokenizer
│   ├── jdDiff.ts          # JD vs. resume coverage & missing-keyword diff helper
│   ├── passportExport.ts  # Proof URL validators, passport Markdown & outreach pitch builders
│   ├── passportShare.ts   # Base64url encoder/decoder for read-only /passport snapshots
│   ├── reviewQueue.ts     # SM-2-lite spaced-repetition scheduler & card builder
│   ├── scoring.ts         # Deterministic readiness formula, end-date shift, next-best-step
│   ├── security.ts        # scrypt PIN hashing, timingSafeEqual, rate limiter, prompt sanitizer
│   └── validation.ts      # Shared Zod input schemas & upload/state size limits
├── store/useCareerStore.ts
└── types/career.ts
tests/                     # Offline node:test suites (scoring, security, validation, markdown, passport, domainLabs, reviewQueue, githubVerify, icsExport, jdDiff, passportShare)
.github/workflows/ci.yml   # ESLint + TypeScript + tests + Next.js build
docs/assets/               # SVG logo, journey diagram & real UI screenshots (01–05*.png)
```

---

## How to Run Locally

### Prerequisites
* Node.js 20+ and npm
* *(Optional)* Free [Google AI Studio](https://aistudio.google.com/apikey) Gemini API key
* *(Optional)* Free [Supabase](https://supabase.com) project for cross-device cloud sync

### Setup

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/MohdShahnawaz7465/career-compass.git
   cd career-compass
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` *(never commit `.env.local`)*:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.6-flash
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   GITHUB_TOKEN=optional_token_for_higher_github_verify_rate_limits
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Run quality checks (offline):**
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

<details>
<summary>Optional: Supabase table SQL (with RLS enabled) & troubleshooting</summary>

To enable cross-device cloud sync in Supabase, run this in your **Supabase SQL Editor** (Row Level Security stays **enabled**—only your server-side `SUPABASE_SERVICE_ROLE_KEY` accesses the table):

```sql
create table if not exists public.student_profiles (
  email text primary key,
  state jsonb not null,
  updated_at timestamptz default now()
);
alter table public.student_profiles enable row level security;
-- No anon/public policies: all reads/writes go through POST /api/profile on the server.
```

* **Seeing `"Sample plan (Offline fallback)"`?** Make sure `GOOGLE_GENERATIVE_AI_API_KEY` is set in `.env.local` and restart `npm run dev`.
* **Never commit `SUPABASE_SERVICE_ROLE_KEY` or `.env.local`.**

</details>

---

## Contributing, Security & License

- [CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) · [CHANGELOG.md](CHANGELOG.md) · [Privacy Policy](https://career-compass-puce-eta.vercel.app/privacy)
- Released under the [MIT License](LICENSE).
