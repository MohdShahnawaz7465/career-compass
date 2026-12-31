'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  FolderGit2,
  GitBranch,
  ExternalLink,
  BarChart3,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Trash2,
  Pencil,
  Award,
  ShieldCheck,
  AlertTriangle,
  Star,
} from 'lucide-react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';
import { PROOF_MULTIPLIER } from '@/lib/scoring';
import { isRepoHostUrl, isValidProofUrl } from '@/lib/passportExport';
import { parseGithubRepoUrl, type GithubVerifyResult } from '@/lib/githubVerify';
import SkillPassportModal from './SkillPassportModal';
import { useToast } from './ToastProvider';

const SkillPassportGraph = dynamic(() => import('./SkillPassportGraph'), {
  ssr: false,
  loading: () => (
    <div className="h-[340px] rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 animate-pulse" />
  ),
});

export default function Step5Projects() {
  const {
    profile,
    skills,
    projects,
    addProject,
    setProjectStatus,
    completeProjectWithProof,
    clearProjectProof,
    deleteProject,
    setStep,
    getReadinessScore,
  } = useCareerStore();
  const { notify } = useToast();

  const role = getRoleById(profile.targetRoleId);
  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifyMeta, setVerifyMeta] = useState<Record<string, GithubVerifyResult>>({});
  const [verifyErrors, setVerifyErrors] = useState<Record<string, string>>({});
  const [generatingProj, setGeneratingProj] = useState(false);
  const [projectError, setProjectError] = useState('');
  const [passportOpen, setPassportOpen] = useState(false);

  if (!role) {
    return (
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-8 text-center space-y-3">
        <p className="text-stone-700 dark:text-stone-300 font-medium">
          Pick a target role first.
        </p>
        <button
          type="button"
          onClick={() => setStep(2)}
          className="min-h-[42px] px-4 rounded-xl bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-sm font-semibold cursor-pointer"
        >
          Go to Step 2
        </button>
      </div>
    );
  }

  const defaultIds = new Set(role.defaultProjects.map((p) => p.id));
  const readiness = getReadinessScore();

  const handleVerifyProof = async (projId: string, rawUrl: string, expectedStack: string[]) => {
    const cleanUrl = rawUrl.trim();
    if (!isValidProofUrl(cleanUrl)) return;

    setVerifyErrors((prev) => ({ ...prev, [projId]: '' }));
    const ghRef = parseGithubRepoUrl(cleanUrl);

    if (!ghRef) {
      completeProjectWithProof(projId, cleanUrl);
      setVerifyMeta((prev) => ({
        ...prev,
        [projId]: {
          verified: false,
          isGithubUrl: false,
          warnings: ['Non-GitHub URL saved — live repo metadata verification applies to public github.com/owner/repo links.'],
        },
      }));
      notify('Project proof link saved! Readiness updated.', 'success');
      return;
    }

    setVerifyingId(projId);
    try {
      const res = await fetch('/api/github/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: ghRef.canonicalUrl, expectedStack }),
      });
      const data = (await res.json()) as GithubVerifyResult;
      if (res.status === 404) {
        const msg = data.error || 'Repository not found or private on GitHub.';
        setVerifyErrors((prev) => ({ ...prev, [projId]: msg }));
        notify(msg, 'error');
        return;
      }
      if (!res.ok) {
        // GitHub API temporarily rate-limited or unreachable: accept link transparently
        completeProjectWithProof(projId, ghRef.canonicalUrl);
        setVerifyMeta((prev) => ({
          ...prev,
          [projId]: {
            verified: false,
            isGithubUrl: true,
            repo: `${ghRef.owner}/${ghRef.repo}`,
            warnings: [data.error || 'GitHub metadata check unavailable right now — URL recorded.'],
          },
        }));
        notify('Saved GitHub URL (live metadata check temporarily unavailable).', 'info');
        return;
      }
      if (!data.verified) {
        const msg = data.warnings?.[0] || 'Repository looks empty — push your code and README first.';
        setVerifyErrors((prev) => ({ ...prev, [projId]: msg }));
        setVerifyMeta((prev) => ({ ...prev, [projId]: data }));
        notify(msg, 'error');
        return;
      }

      setVerifyMeta((prev) => ({ ...prev, [projId]: data }));
      completeProjectWithProof(projId, ghRef.canonicalUrl);
      notify(`Verified ${data.repo} via GitHub API! Readiness updated.`, 'success');
    } catch {
      completeProjectWithProof(projId, ghRef.canonicalUrl);
      notify('Saved GitHub URL (offline — live verification skipped).', 'info');
    } finally {
      setVerifyingId(null);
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
        const msg = data.error || 'Could not generate a custom project right now.';
        setProjectError(msg);
        notify(msg, 'error');
        return;
      }
      if (data.project) {
        addProject(data.project);
        notify(`Added custom project: "${data.project.title}"`, 'success');
      }
    } catch {
      const msg = 'Network error while generating a custom project. Please try again.';
      setProjectError(msg);
      notify(msg, 'error');
    } finally {
      setGeneratingProj(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full">
            Step 5 · Practical Projects &amp; GitHub Verification
          </span>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-50 mt-2">
            Build Real {role.title} Projects
          </h2>
          <p className="text-stone-600 dark:text-stone-400 text-sm mt-1">
            Public <code className="font-mono text-xs px-1 rounded bg-stone-100 dark:bg-stone-800">github.com/owner/repo</code> links are verified live via the GitHub API (size, README, languages) to unlock{' '}
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              Project-Backed (100%)
            </span>
            .
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleGenerateCustomProject}
            disabled={generatingProj}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 text-amber-950 dark:text-amber-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-amber-600" />
            {generatingProj ? 'Suggesting...' : '+ Suggest Project for My Gaps'}
          </button>
          <div className="px-5 py-2.5 rounded-2xl bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-center">
            <div className="text-[10px] uppercase tracking-wider text-amber-300 dark:text-stone-900 font-semibold">
              Verified Readiness
            </div>
            <div className="text-2xl font-extrabold">{readiness}%</div>
          </div>
        </div>
      </div>

      {projectError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium"
        >
          {projectError}
        </div>
      )}

      {/* Project Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((proj) => {
          const isCustom = !defaultIds.has(proj.id);
          const draftUrl = proofUrls[proj.id] || '';
          const urlValid = isValidProofUrl(draftUrl);
          const isRepoHost = urlValid && isRepoHostUrl(draftUrl);
          const meta = verifyMeta[proj.id];
          const errMsg = verifyErrors[proj.id];
          const isChecking = verifyingId === proj.id;

          return (
            <div
              key={proj.id}
              className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                    <FolderGit2 className="w-4 h-4" />
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                      {proj.level}
                    </span>
                    {isCustom && (
                      <button
                        type="button"
                        aria-label={`Delete custom project ${proj.title}`}
                        onClick={() => {
                          deleteProject(proj.id);
                          notify(`Removed "${proj.title}".`, 'info');
                        }}
                        className="p-1.5 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/60 text-stone-400 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-base text-stone-900 dark:text-stone-50">
                    {proj.title}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed mt-1">
                    {proj.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {proj.stack.map((st) => (
                    <span
                      key={st}
                      className="text-[10px] px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200"
                    >
                      {st}
                    </span>
                  ))}
                </div>

                {proj.deliverables?.length > 0 && (
                  <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      What to Build
                    </div>
                    <ul className="space-y-1 text-[11px] text-stone-700 dark:text-stone-300">
                      {proj.deliverables.map((item, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600/80 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {proj.referenceRepoUrl && (
                  <a
                    href={proj.referenceRepoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:text-amber-950 underline pt-1"
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    {proj.referenceRepoLabel || 'Reference Repo / Guide'}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {proj.status === 'completed' ? (
                <div className="space-y-2 pt-3 border-t border-stone-100 dark:border-stone-800 text-xs">
                  <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {meta?.verified ? 'GitHub Verified (100%)' : 'Project-Backed (100%)'}
                    </span>
                    <a
                      href={proj.proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 underline"
                    >
                      View Proof <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {meta?.verified && (
                    <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-semibold text-emerald-900 dark:text-emerald-200">
                        <span>{meta.repo}</span>
                        <span className="inline-flex items-center gap-0.5"><Star className="w-3 h-3" />{meta.stars}</span>
                        <span>{meta.hasReadme ? 'README ✓' : 'No README'}</span>
                      </div>
                      {meta.languages && meta.languages.length > 0 && (
                        <div className="text-emerald-800/90 dark:text-emerald-300/90">
                          Languages: {meta.languages.slice(0, 4).join(', ')}
                        </div>
                      )}
                    </div>
                  )}

                  {meta?.warnings?.map((w, idx) => (
                    <p key={idx} className="text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      {w}
                    </p>
                  ))}

                  <button
                    type="button"
                    onClick={() => {
                      setProofUrls((prev) => ({ ...prev, [proj.id]: proj.proofUrl || '' }));
                      clearProjectProof(proj.id);
                      notify('Proof link unlocked for editing.', 'info');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" /> Edit / Remove Proof URL
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 pt-3 border-t border-stone-100 dark:border-stone-800">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    {(['not_started', 'in_progress'] as const).map((st) => {
                      const active = proj.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setProjectStatus(proj.id, st)}
                          className={`flex-1 min-h-[30px] rounded-lg border font-semibold transition cursor-pointer ${
                            active
                              ? st === 'in_progress'
                                ? 'bg-amber-100 dark:bg-amber-900/60 border-amber-400 text-amber-950 dark:text-amber-200'
                                : 'bg-stone-200 dark:bg-stone-700 border-stone-400 text-stone-900 dark:text-stone-100'
                              : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-400'
                          }`}
                        >
                          {st === 'in_progress' ? 'In Progress' : 'Not Started'}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1">
                    <input
                      type="url"
                      value={draftUrl}
                      onChange={(e) => {
                        setProofUrls((prev) => ({ ...prev, [proj.id]: e.target.value }));
                        if (errMsg) setVerifyErrors((prev) => ({ ...prev, [proj.id]: '' }));
                      }}
                      placeholder="https://github.com/you/project"
                      className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs"
                    />
                    {draftUrl.trim() && !urlValid && (
                      <p className="text-[11px] text-rose-700 dark:text-rose-300">
                        Enter a full URL starting with https:// (including a path to your repo or demo).
                      </p>
                    )}
                    {urlValid && !isRepoHost && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300">
                        Tip: Public GitHub repo URLs get live API metadata verification.
                      </p>
                    )}
                    {errMsg && (
                      <p role="alert" className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                        {errMsg}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!urlValid || isChecking}
                    onClick={() => handleVerifyProof(proj.id, draftUrl, proj.stack)}
                    className="w-full min-h-[40px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 dark:disabled:text-stone-500 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isChecking ? 'Verifying on GitHub...' : 'Verify Project Proof'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Skill Mastery & Live Skill Passport */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-600" />
            Skill Mastery &amp; Live Skill Passport
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPassportOpen(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-900 dark:text-emerald-200 text-xs font-semibold cursor-pointer"
            >
              <Award className="w-4 h-4" />
              Export Passport
            </button>
            <button
              type="button"
              onClick={() => setStep(6)}
              className="min-h-[40px] inline-flex items-center gap-2 px-5 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold cursor-pointer"
            >
              Continue to Interview Coach
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {skills.map((sk) => {
            const pct = Math.round(PROOF_MULTIPLIER[sk.proofLevel] * 100);
            return (
              <div
                key={sk.skillId}
                className="p-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-800/50 space-y-1.5"
              >
                <div className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                  {sk.skillName}
                </div>
                <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-stone-700 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      pct === 100
                        ? 'bg-emerald-600'
                        : pct >= 60
                          ? 'bg-blue-600'
                          : pct > 0
                            ? 'bg-amber-500'
                            : 'bg-stone-300 dark:bg-stone-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-stone-500 dark:text-stone-400">
                  <span className="capitalize">{sk.proofLevel.replace('_', ' ')}</span>
                  <span className="font-bold text-stone-700 dark:text-stone-200">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>

        <SkillPassportGraph roleTitle={role.title} skills={skills} readinessScore={readiness} />
      </div>

      <SkillPassportModal open={passportOpen} onClose={() => setPassportOpen(false)} />
    </div>
  );
}
