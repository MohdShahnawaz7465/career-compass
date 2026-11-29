'use client';

import { Briefcase, ExternalLink, CheckCircle2, AlertCircle } from 'lucide-react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';

export default function Step6Jobs() {
  const { profile, skills, getReadinessScore, setStep } = useCareerStore();
  const role = getRoleById(profile.targetRoleId);

  if (!role) {
    return (
      <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-3">
        <p className="text-stone-700 font-medium">Pick a target role first to see matching job openings.</p>
        <button
          type="button"
          onClick={() => setStep(2)}
          className="px-4 py-2 rounded-xl bg-stone-900 text-white text-sm font-semibold cursor-pointer"
        >
          Go to Step 2
        </button>
      </div>
    );
  }

  const readiness = getReadinessScore();
  const verifiedSkills = skills.filter(
    (s) => s.proofLevel === 'quiz_verified' || s.proofLevel === 'project_backed'
  );
  const remainingSkills = skills.filter(
    (s) => s.proofLevel === 'none' || s.proofLevel === 'claimed'
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            Step 7 · Opportunities & Job Openings
          </span>
          <h2 className="text-2xl font-bold text-stone-900 mt-2">
            Relevant Openings for {role.title}
          </h2>
          <p className="text-stone-600 text-sm mt-1">
            Apply to live internships and entry-level roles matched to your current readiness ({readiness}%).
          </p>
        </div>
        <div className="px-5 py-3 rounded-2xl bg-stone-900 text-white text-center shrink-0">
          <div className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
            Your Readiness
          </div>
          <div className="text-2xl font-extrabold">{readiness}%</div>
        </div>
      </div>

      {/* Skills Match Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Verified Skills You Can Highlight on Applications
          </div>
          <div className="flex flex-wrap gap-1.5">
            {verifiedSkills.length > 0 ? (
              verifiedSkills.map((s) => (
                <span
                  key={s.skillId}
                  className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-xs font-semibold text-emerald-900"
                >
                  {s.skillName}
                </span>
              ))
            ) : (
              <span className="text-xs text-emerald-900/80">
                Complete the quiz or verify a project to unlock verified skill badges.
              </span>
            )}
          </div>
        </div>

        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            Skills Still In Progress
          </div>
          <div className="flex flex-wrap gap-1.5">
            {remainingSkills.map((s) => (
              <span
                key={s.skillId}
                className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 text-xs font-medium text-stone-800"
              >
                {s.skillName}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Live Job & Internship Openings */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {role.jobOpenings?.map((job) => (
          <a
            key={job.applyUrl}
            href={job.applyUrl}
            target="_blank"
            rel="noreferrer"
            className="bg-white border border-stone-200 hover:border-emerald-500 rounded-2xl p-5 shadow-sm transition flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                  <Briefcase className="w-4 h-4" />
                </span>
                <ExternalLink className="w-4 h-4 text-stone-400" />
              </div>
              <h3 className="font-bold text-base text-stone-900">{job.title}</h3>
              <p className="text-xs text-stone-600">
                {job.companyType} · {job.location}
              </p>
            </div>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {job.skills.map((sk) => (
                  <span key={sk} className="text-[11px] px-2 py-0.5 rounded bg-stone-100 text-stone-700">
                    {sk}
                  </span>
                ))}
              </div>
              <div className="text-xs font-bold text-emerald-700">
                Explore Live Openings →
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
