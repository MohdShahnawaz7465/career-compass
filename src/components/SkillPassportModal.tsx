'use client';

import { useEffect } from 'react';
import { Award, Copy, Download, Link2, Printer, X, CheckCircle2, FolderGit2, Clock } from 'lucide-react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';
import { PROOF_MULTIPLIER } from '@/lib/scoring';
import { buildPassportMarkdown, downloadTextFile } from '@/lib/passportExport';
import { encodePassportPayload } from '@/lib/passportShare';
import { useToast } from './ToastProvider';

export default function SkillPassportModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    profile,
    skills,
    projects,
    studyLogs,
    getReadinessScore,
    getProgressPercent,
  } = useCareerStore();
  const { notify } = useToast();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const role = getRoleById(profile.targetRoleId);
  const roleTitle = role?.title || 'Target Career Track';
  const readiness = getReadinessScore();
  const progress = getProgressPercent();
  const totalStudyHours = studyLogs.reduce((sum, entry) => sum + entry.hours, 0);
  const completedProjects = projects.filter((p) => p.status === 'completed' && p.proofUrl);
  const markdown = buildPassportMarkdown({
    profile,
    roleTitle,
    readinessScore: readiness,
    progressPercent: progress,
    skills,
    projects,
    studyLogs,
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      notify('Skill Passport copied as Markdown — ready for GitHub or LinkedIn!', 'success');
    } catch {
      notify('Could not access clipboard. Use Download .md instead.', 'error');
    }
  };

  const handleDownload = () => {
    const slug = roleTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    downloadTextFile(`skill-passport-${slug || 'compass'}.md`, markdown);
    notify('Downloaded Skill Passport (.md).', 'success');
  };

  const handleCopyShareLink = async () => {
    const token = encodePassportPayload({
      name: profile.name || 'Compass Student',
      edu: profile.education || '',
      role: roleTitle,
      score: readiness,
      effort: progress,
      hours: totalStudyHours,
      skills: skills.map((s) => ({ n: s.skillName, w: s.weight, p: s.proofLevel })),
      projects: completedProjects.map((p) => ({ t: p.title, u: p.proofUrl || '' })),
      ts: new Date().toISOString().slice(0, 10),
    });
    const shareUrl = `${window.location.origin}/passport?d=${encodeURIComponent(token)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      notify('Shareable read-only Passport link copied!', 'success');
    } catch {
      notify('Could not copy share link. Please allow clipboard access.', 'error');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0 print:block"
      role="dialog"
      aria-modal="true"
      aria-labelledby="passport-modal-title"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 my-auto print:shadow-none print:border-0 print:max-w-none print:p-8">
        <div className="no-print flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-600" />
            <h3 id="passport-modal-title" className="font-bold text-base text-stone-900 dark:text-stone-100">
              Shareable Skill Passport
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close skill passport"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Badge Card */}
        <div className="passport-print-area rounded-2xl border-2 border-stone-900 dark:border-amber-500/70 bg-[#FAF8F5] dark:bg-stone-950 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-stone-200 dark:border-stone-800">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">
                Compass · Verified Skill Passport
              </p>
              <h4 className="text-xl font-extrabold text-stone-900 dark:text-stone-50 mt-0.5">
                {profile.name.trim() || 'Compass Student'}
              </h4>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                {roleTitle}
                {profile.education ? ` · ${profile.education}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="px-4 py-2.5 rounded-2xl bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-center">
                <div className="text-[10px] uppercase tracking-wider font-semibold opacity-80">
                  Readiness
                </div>
                <div className="text-2xl font-extrabold leading-tight">{readiness}%</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
              <div className="text-[10px] uppercase text-stone-500 dark:text-stone-400 font-semibold">
                Roadmap Effort
              </div>
              <div className="text-base font-extrabold text-stone-900 dark:text-stone-100 mt-0.5">
                {progress}%
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
              <div className="text-[10px] uppercase text-stone-500 dark:text-stone-400 font-semibold flex items-center justify-center gap-1">
                <FolderGit2 className="w-3 h-3" /> Projects
              </div>
              <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">
                {completedProjects.length}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
              <div className="text-[10px] uppercase text-stone-500 dark:text-stone-400 font-semibold flex items-center justify-center gap-1">
                <Clock className="w-3 h-3" /> Logged Study
              </div>
              <div className="text-base font-extrabold text-amber-700 dark:text-amber-400 mt-0.5">
                {totalStudyHours}h
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h5 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Skill Verification Tiers
            </h5>
            {skills.length === 0 ? (
              <p className="text-xs text-stone-500 italic">
                Select a target role in Step 2 to generate your Skill Passport.
              </p>
            ) : (
              <div className="space-y-2">
                {skills.map((sk) => {
                  const pct = Math.round(PROOF_MULTIPLIER[sk.proofLevel] * 100);
                  const barColor =
                    pct === 100
                      ? 'bg-emerald-600'
                      : pct >= 60
                        ? 'bg-blue-600'
                        : pct > 0
                          ? 'bg-amber-500'
                          : 'bg-stone-300 dark:bg-stone-700';
                  return (
                    <div key={sk.skillId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-stone-800 dark:text-stone-200">
                          {sk.skillName}{' '}
                          <span className="font-normal text-stone-500 dark:text-stone-400">
                            ({sk.weight}% weight)
                          </span>
                        </span>
                        <span className="font-semibold capitalize text-stone-700 dark:text-stone-300">
                          {sk.proofLevel.replace('_', ' ')} · {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                        <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {completedProjects.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-stone-200 dark:border-stone-800">
              <h5 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Verified Proof-of-Work Links
              </h5>
              <ul className="space-y-1">
                {completedProjects.map((p) => (
                  <li key={p.id} className="flex items-center gap-2 text-xs text-stone-800 dark:text-stone-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="font-semibold">{p.title}:</span>
                    <a
                      href={p.proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-700 dark:text-amber-400 underline truncate"
                    >
                      {p.proofUrl}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-[10px] text-stone-500 dark:text-stone-400 pt-1">
            Generated locally by Compass · Proof tiers: Claimed (20%) → Quiz / Explain-Back (60%) → Project-Backed (100%).
          </p>
        </div>

        {/* Export Actions */}
        <div className="no-print flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs font-semibold text-emerald-900 dark:text-emerald-200 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            Copy Share Link
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-100 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Markdown
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-xs font-semibold text-amber-950 dark:text-amber-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download .md
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
