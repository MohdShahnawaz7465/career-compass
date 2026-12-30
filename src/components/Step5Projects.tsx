'use client';

import { useState } from 'react';
import {
  FolderGit2,
  GitBranch,
  ExternalLink,
  BarChart3,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';
import { PROOF_MULTIPLIER } from '@/lib/scoring';
import SkillPassportGraph from './SkillPassportGraph';

export default function Step5Projects() {
  const {
    profile,
    skills,
    projects,
    addProject,
    completeProjectWithProof,
    setStep,
    getReadinessScore,
  } = useCareerStore();

  const role = getRoleById(profile.targetRoleId);
  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});
  const [generatingProj, setGeneratingProj] = useState(false);
  const [projectError, setProjectError] = useState('');

  if (!role) {
    return (
      <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-3">
        <p className="text-stone-700 font-medium">Pick a target role first.</p>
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

  const isValidProofUrl = (raw: string) => {
    try {
      const parsed = new URL(raw.trim());
      return (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        parsed.hostname.includes('.') &&
        parsed.pathname.length > 1
      );
    } catch {
      return false;
    }
  };

  const handleGenerateCustomProject = async () => {
    setGeneratingProj(true);
    setProjectError('');
    try {
      const weak = skills.filter(
        (s) => s.proofLevel === 'none' || s.proofLevel === 'claimed'
      );
      const res = await fetch('/api/ai/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roleId: role.id,
          weakSkillIds: weak.map((s) => s.skillId),
          weakSkillNames: weak.map((s) => s.skillName),
          existingTitles: projects.map((p) => p.title),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProjectError(data.error || 'Could not generate a custom project right now.');
        return;
      }
      if (data.project) {
        addProject(data.project);
      }
    } catch {
      setProjectError('Network error while generating a custom project. Please try again.');
    } finally {
      setGeneratingProj(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            Step 5 · Practical Projects & Proof-of-Work
          </span>
          <h2 className="text-2xl font-bold text-stone-900 mt-2">
            Build Real {role.title} Projects
          </h2>
          <p className="text-stone-600 text-sm mt-1">
            Study the reference GitHub repo, build your version, and submit your GitHub URL to unlock{' '}
            <span className="font-semibold text-emerald-700">Project-Backed (100%)</span>.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleGenerateCustomProject}
            disabled={generatingProj}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-amber-600" />
            {generatingProj ? 'Suggesting...' : '+ Suggest Project for My Gaps'}
          </button>
          <div className="px-5 py-3 rounded-2xl bg-stone-900 text-white text-center">
            <div className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
              Verified Readiness
            </div>
            <div className="text-2xl font-extrabold">{readiness}%</div>
          </div>
        </div>
      </div>

      {/* Practical Portfolio Projects */}
      {projectError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium"
        >
          {projectError}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {projects.map((proj) => (
          <div
            key={proj.id}
            className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                  <FolderGit2 className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700">
                  {proj.level}
                </span>
              </div>
              <h3 className="font-bold text-base text-stone-900">{proj.title}</h3>
              <p className="text-xs text-stone-600 leading-relaxed">{proj.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {proj.stack.map((st) => (
                  <span key={st} className="text-[10px] px-2 py-0.5 rounded bg-stone-100 text-stone-800">
                    {st}
                  </span>
                ))}
              </div>
              {proj.referenceRepoUrl && (
                <a
                  href={proj.referenceRepoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-amber-950 underline pt-1"
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  {proj.referenceRepoLabel || 'Reference GitHub Repo'}
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {proj.status === 'completed' ? (
              <div className="flex items-center justify-between pt-3 border-t border-stone-100 text-xs text-emerald-800 font-semibold">
                <span>✓ Project-Backed</span>
                <a
                  href={proj.proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 underline"
                >
                  View Repo <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ) : (
              <div className="space-y-2 pt-3 border-t border-stone-100">
                <input
                  type="url"
                  value={proofUrls[proj.id] || ''}
                  onChange={(e) =>
                    setProofUrls((prev) => ({ ...prev, [proj.id]: e.target.value }))
                  }
                  placeholder="https://github.com/you/project"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs"
                />
                <button
                  type="button"
                  disabled={!isValidProofUrl(proofUrls[proj.id] || '')}
                  onClick={() => completeProjectWithProof(proj.id, proofUrls[proj.id])}
                  className="w-full py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Verify Project Proof (Valid URL Required)
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Skill Mastery & Live Skill Passport */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base text-stone-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-600" />
            Skill Mastery & Live Skill Passport
          </h3>
          <button
            type="button"
            onClick={() => setStep(6)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold cursor-pointer"
          >
            Continue to Interview Coach
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {skills.map((sk) => {
            const pct = Math.round(PROOF_MULTIPLIER[sk.proofLevel] * 100);
            return (
              <div key={sk.skillId} className="p-3 rounded-xl border border-stone-200 bg-stone-50/70 space-y-1.5">
                <div className="text-xs font-semibold text-stone-900 truncate">{sk.skillName}</div>
                <div className="h-1.5 w-full rounded-full bg-stone-200 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      pct === 100 ? 'bg-emerald-600' : pct >= 60 ? 'bg-blue-600' : pct > 0 ? 'bg-amber-500' : 'bg-stone-300'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-stone-500">
                  <span className="capitalize">{sk.proofLevel.replace('_', ' ')}</span>
                  <span className="font-bold text-stone-700">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>

        <SkillPassportGraph roleTitle={role.title} skills={skills} readinessScore={readiness} />
      </div>
    </div>
  );
}
