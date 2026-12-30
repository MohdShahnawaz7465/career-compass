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

[Demo & Video](#demo--working-video) · [Problem & Solution](#project-overview--problem-solved) · [How It Works](#how-the-7-step-journey-works) · [AI & Scoring](#ai-tools-used--their-contribution) · [Run Locally](#how-to-run-locally)

</div>

---

## Demo & Working Video

> **Working Demo Video & Live Deployment**
> - **Working Demo Video:** https://youtu.be/ZD1f9yL1vBE
> - **Live Deployed App (Vercel):** https://career-compass-puce-eta.vercel.app/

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
| **1** | **Onboarding & Audit** | Select degree/course, interests, weekly hours, and up to **3 career goals** across **4 fields** (or pick *"Not sure yet"*). Upload a **PDF resume** (`unpdf` extracts real text) or paste a **Job Description (JD)** for an instant match report. |
| **2** | **Career Test Drive** | Before committing, try a 10-minute real-world task — a live **Sandpack React editor** for Full Stack or realistic debugging/decision scenarios for AI/ML, Data Science, Backend, Cybersecurity, DevOps, MedTech, Business, and UI/UX. |
| **3** | **10-Min Skill Check** | A focused **10-question timed quiz** (5 weighted skills × 2 questions, 10:00 countdown). Generates a **You Have \| Identified Gaps \| To Develop** breakdown, a **Recharts Skill Radar**, and a **React Flow Skill Passport**. |
| **4** | **Adaptive AI Roadmap** | Renders a colorful **Interactive Roadmap Flowchart** (`@xyflow/react`), weekly task cards, **Before vs. After** Busy-Week Re-Planner (shifting end dates when hours drop), a **Day/Week Study Log**, curated **YouTube/Docs sources**, and **Teach It Back** (voice or text). |
| **5** | **Practical Projects** | Tiered real-world projects with **reference GitHub repos**, plus **"+ Suggest Project for My Gaps"** AI generator. Submitting a **GitHub/live URL** upgrades targeted skills to **`Project-Backed (100%)`**. |
| **6** | **AI Mock Interviewer** | Role-specific interview questions tailored to weak skills, graded `/10` with strengths, missing keywords, and a clean model answer. |
| **7** | **Jobs & Openings** | Curated internship and entry-level job boards matched to the student's target role and verified skills. |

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

### Multi-Field & Multi-Course Support (9 Tracks)
* **Engineering & Tech:** Full Stack Developer, AI / ML Engineer, Data Scientist, Backend & Cloud Engineer, Cybersecurity Engineer, DevOps & Cloud Engineer
* **Medical & Healthcare:** Healthcare & MedTech Analyst
* **Business & Finance:** Product & Business Analyst
* **Design & Creative:** UI / UX & Product Designer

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
| `POST /api/ai/interview` | Generates role-specific interview questions and evaluates answers with missing keywords + model answers |

---

## Repository Layout

```text
src/
├── app/
│   ├── api/
│   │   ├── ai/            # audit, discover, explain, interview, parse-resume, projects, roadmap
│   │   └── profile/       # RLS-backed Supabase sync (POST load/save, salted scrypt PIN)
│   ├── error.tsx          # App Router error boundary
│   ├── globals.css        # Warm editorial theme (#FAF8F5) + React Flow styles
│   ├── layout.tsx         # Root metadata, Open Graph/Twitter tags & typography
│   ├── not-found.tsx      # 404 page
│   └── page.tsx           # 7-step navigation shell & reset confirmation
├── components/
│   ├── AccountModal.tsx   # Email + PIN cloud sync modal (ARIA, Escape close, sessionStorage)
│   ├── RoadmapFlowchart.tsx
│   ├── SkillPassportGraph.tsx
│   └── Step1Onboarding.tsx ... Step5Projects.tsx, Step6Interview.tsx, Step7Jobs.tsx
├── data/roles.json        # 9 career tracks, weighted skills, 10-Q banks, resources, repos, jobs
├── lib/
│   ├── ai.ts              # Gemini model initializer (supports GEMINI_MODEL override)
│   ├── scoring.ts         # Deterministic readiness formula, end-date shift, next-best-step
│   ├── security.ts        # scrypt PIN hashing, timingSafeEqual, rate limiter, prompt sanitizer
│   └── validation.ts      # Shared Zod input schemas & upload/state size limits
├── store/useCareerStore.ts
└── types/career.ts
tests/                     # Offline node:test suites (scoring, security, validation)
.github/workflows/ci.yml   # ESLint + TypeScript + tests + Next.js build
docs/assets/               # SVG logo & journey diagram used in this README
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

- [CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) · [CHANGELOG.md](CHANGELOG.md)
- Released under the [MIT License](LICENSE).
