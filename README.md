# Compass — AI-Powered Career Development Platform

> **Try karo → Target chuno → Prove karo.**  
> Built for the **UnsaidTalks AI-Powered Career Development Hackathon (29 November 2026)**.

---

## Demo & Working Video (Mandatory)
* **Working Demo Video (Google Drive):** `[PASTE_YOUR_GOOGLE_DRIVE_LINK_HERE]` *(Ensure sharing is set to "Anyone with the link can view")*
* **Live Deployed App:** `[PASTE_YOUR_VERCEL_URL_HERE]` *(Optional)*

---

## 1. Project Overview & Problem Solved
Students across engineering, management, medical, and design streams often struggle with career confusion — relying on scattered tutorials and generic roadmaps without knowing **where they stand**, **what skills they actually lack**, or **what to build next**.

**Compass** solves this by taking a student from **confusion to verified career readiness** through an honest, structured 7-step journey:
1. **Onboarding & Honest Audit:** Course/stream selector (`B.Tech`, `MCA`, `MBA`, `B.Com`, `B.Pharma`, `MBBS`, `B.Des`, etc.), PDF Resume parser, and **JD Matcher**.
2. **Career Test Drive:** Interactive mini-challenges (live **Sandpack** React editor & real-world debugging scenarios) before locking a target role.
3. **10-Minute Diagnostic Skill Check:** Timed 10-question assessment (5 core skills × 2 questions) generating a **Skill Gap Report**, **Recharts Radar Chart**, and **React Flow Skill Passport**.
4. **Adaptive AI Roadmap & Study Log:** Visual **Roadmap Flowchart** (`@xyflow/react`), **Busy-Week Re-Planner** (with Before vs. After end-date shift), daily/weekly **Study Track Record**, curated **YouTube/Docs learning sources**, and **Concept Check: Teach It Back** (voice or text).
5. **Practical Portfolio Projects:** Tiered real-world projects with **reference GitHub repos**; requires a real GitHub/live URL to upgrade skills to **`Project-Backed (100%)`**.
6. **AI Mock Interview Coach:** Role-specific interview questions graded `/10` with strengths, missing keywords, and model answers.
7. **Opportunities & Job Openings:** Live internship and entry-level job boards matched to the student's target role.

---

## 2. Key Features
* **Honest Progress vs. Readiness Separation:** Ticking roadmap tasks tracks *Effort Progress %*; **Verified Readiness %** rises *only* through Quiz Verification, Teach-It-Back checks, or GitHub Project Proof.
* **Skill Passport (`Claimed → Quiz-Verified → Project-Backed`):** Deterministic weighted scoring (`roles.json` + `scoring.ts`) — AI explains and guides, never hallucinates fake scores.
* **Cross-Device Cloud Sync:** Lightweight Email Sign-In backed by **Supabase** + `localStorage` auto-save.
* **Multi-Field & Inclusive:** Supports 9 career tracks across **Engineering & Tech**, **Medical & Healthcare**, **Business & Finance**, and **Design & Creative**.

---

## 3. Tech Stack Used
* **Frontend & Full-Stack:** Next.js 16 (App Router), React, TypeScript, Tailwind CSS
* **State & Persistence:** Zustand + `localStorage` + **Supabase** REST API (`student_profiles`)
* **Interactive & Visual Libraries:**
  * `@xyflow/react` (React Flow) — Interactive Roadmap Flowchart & Skill Passport Graph
  * `@codesandbox/sandpack-react` (Sandpack) — In-browser live React/JS code editor
  * `recharts` — Skill Gap Radar Chart
  * `motion` — Smooth UI animations
  * `unpdf` — Server-side PDF resume text extraction
  * **Web Speech API** — Voice input for Concept Check: Teach It Back

---

## 4. AI Tools Used & Their Contribution
* **Google Gemini (`gemini-2.0-flash`) via Vercel AI SDK (`ai`, `@ai-sdk/google`) + Zod:**
  * **Resume & Skill Auditor (`/api/ai/audit`, `/api/ai/parse-resume`):** Extracts skills from uploaded PDFs/text and flags missing project proof.
  * **Career Discovery & JD Matcher (`/api/ai/discover`):** Recommends best-fit roles and compares student profiles against pasted job descriptions.
  * **Adaptive Roadmap Architect (`/api/ai/roadmap`):** Generates and re-balances week-by-week learning plans when weekly hours change.
  * **Teach-It-Back Evaluator (`/api/ai/explain`):** Grades student explanations in plain words, asks a follow-up question, and recommends re-watch sources if clarity is low.
  * **Mock Interview Coach (`/api/ai/interview`):** Generates role-specific questions and evaluates answers with missing keywords and model responses.
  * *(Includes an honest `"Sample plan (Offline fallback)"` mode so the platform remains 100% functional even offline or under rate limits.)*

---

## 5. How to Run the Project Locally

1. **Clone the repository:**
   ```bash
   git clone <YOUR_PUBLIC_GITHUB_REPO_URL>
   cd career-compass
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   Copy `.env.example` to `.env.local` and add your keys *(never commit `.env.local`)*:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.
