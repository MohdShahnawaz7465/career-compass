import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'Privacy & Data Policy — Compass',
  description: 'How Compass handles browser storage, optional cloud sync, resumes, and AI prompts.',
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#FAF8F5] dark:bg-stone-950 text-stone-900 dark:text-stone-100 px-4 py-10 sm:py-16">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Compass
        </Link>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-10 shadow-sm space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Privacy &amp; Data Policy</h1>
              <p className="text-xs text-stone-500 dark:text-stone-400">Last updated: December 31, 2026</p>
            </div>
          </div>

          <section className="space-y-2 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
            <h2 className="font-bold text-base text-stone-900 dark:text-stone-100">1. Local-First by Default</h2>
            <p>
              Compass works without creating an account. Your profile, quiz answers, roadmap tasks, study logs,
              review cards, and saved job tags are saved directly inside your browser&apos;s{' '}
              <code className="font-mono text-xs px-1 py-0.5 rounded bg-stone-100 dark:bg-stone-800">localStorage</code>.
              Clicking <strong>Reset</strong> clears your local browser session immediately.
            </p>
          </section>

          <section className="space-y-2 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
            <h2 className="font-bold text-base text-stone-900 dark:text-stone-100">2. Optional Account &amp; Cloud Sync</h2>
            <p>
              If you opt into cross-device sync using an email + 4–12 character PIN, credentials are sent strictly via{' '}
              <code className="font-mono text-xs px-1 py-0.5 rounded bg-stone-100 dark:bg-stone-800">POST /api/profile</code>.
              Your PIN is hashed server-side with random-salted <strong>scrypt</strong>, verified in constant time, and
              never saved in <code className="font-mono text-xs px-1 py-0.5 rounded bg-stone-100 dark:bg-stone-800">localStorage</code>{' '}
              (tab-scoped <code className="font-mono text-xs px-1 py-0.5 rounded bg-stone-100 dark:bg-stone-800">sessionStorage</code> only).
              Cloud profiles live in a Row-Level-Security-enabled Supabase table accessible only through the server.
            </p>
          </section>

          <section className="space-y-2 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
            <h2 className="font-bold text-base text-stone-900 dark:text-stone-100">3. Resumes, AI Prompts &amp; Third-Party APIs</h2>
            <ul className="list-disc list-inside space-y-1">
              <li>
                <strong>Resume files (PDF/TXT/MD, max 5 MB):</strong> Parsed in memory to extract text and skills; raw
                uploaded files are never permanently stored on disk.
              </li>
              <li>
                <strong>AI features:</strong> Text you explicitly submit to Audit, JD Match, Roadmap, Teach-It-Back,
                Projects, or Mock Interview is sent to Google Gemini when configured. Avoid pasting sensitive
                government IDs, passwords, or private keys.
              </li>
              <li>
                <strong>Public APIs:</strong> Live job search uses Remotive / Arbeitnow public feeds; project proof
                verification checks public GitHub repository metadata via the GitHub REST API.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
            <h2 className="font-bold text-base text-stone-900 dark:text-stone-100">4. Questions or Data Deletion</h2>
            <p>
              Compass is open-source (MIT License). For cloud profile removal or privacy questions, open an issue at{' '}
              <a
                href="https://github.com/MohdShahnawaz7465/career-compass/issues"
                target="_blank"
                rel="noreferrer"
                className="text-amber-800 dark:text-amber-400 underline"
              >
                github.com/MohdShahnawaz7465/career-compass
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
