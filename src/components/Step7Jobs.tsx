'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Copy,
  Award,
  Bookmark,
  Send,
  CalendarCheck,
  RefreshCw,
  Globe,
} from 'lucide-react';
import { getRoleById, useCareerStore } from '@/store/useCareerStore';
import type { JobApplicationStatus, LiveJobListing } from '@/types/career';
import { buildOutreachPitch } from '@/lib/passportExport';
import SkillPassportModal from './SkillPassportModal';
import { useToast } from './ToastProvider';

const STATUS_META: Record<
  JobApplicationStatus,
  { label: string; activeCls: string; icon: typeof Bookmark }
> = {
  saved: {
    label: 'Saved',
    activeCls: 'bg-amber-100 dark:bg-amber-900/60 border-amber-400 text-amber-950 dark:text-amber-200',
    icon: Bookmark,
  },
  applied: {
    label: 'Applied',
    activeCls: 'bg-blue-100 dark:bg-blue-900/60 border-blue-400 text-blue-950 dark:text-blue-200',
    icon: Send,
  },
  interviewing: {
    label: 'Interviewing',
    activeCls: 'bg-emerald-100 dark:bg-emerald-900/60 border-emerald-400 text-emerald-950 dark:text-emerald-200',
    icon: CalendarCheck,
  },
};

export default function Step7Jobs() {
  const {
    profile,
    skills,
    projects,
    savedJobs,
    setJobStatus,
    getReadinessScore,
    setStep,
  } = useCareerStore();
  const { notify } = useToast();

  const [filter, setFilter] = useState<'all' | JobApplicationStatus>('all');
  const [passportOpen, setPassportOpen] = useState(false);

  const [liveJobs, setLiveJobs] = useState<LiveJobListing[]>([]);
  const [liveSource, setLiveSource] = useState<string>('');
  const [liveNote, setLiveNote] = useState<string>('');
  const [loadingLive, setLoadingLive] = useState<boolean>(false);

  const role = getRoleById(profile.targetRoleId);

  const fetchLiveJobs = useCallback(async (roleId: string, showToast = false) => {
    setLoadingLive(true);
    setLiveNote('');
    try {
      const res = await fetch(`/api/jobs?roleId=${encodeURIComponent(roleId)}`);
      const data = await res.json();
      if (!res.ok) {
        setLiveJobs([]);
        setLiveSource('');
        setLiveNote(data.error || 'Could not load live remote jobs right now.');
        return;
      }
      setLiveJobs(Array.isArray(data.listings) ? data.listings : []);
      setLiveSource(data.isLive ? data.source : '');
      if (!data.isLive && data.message) {
        setLiveNote(data.message);
      } else if (showToast && data.listings?.length) {
        notify(`Loaded ${data.listings.length} live openings from ${data.source}.`, 'success');
      }
    } catch {
      setLiveJobs([]);
      setLiveSource('');
      setLiveNote('Live remote job feeds are unavailable offline — use the curated search links below.');
    } finally {
      setLoadingLive(false);
    }
  }, [notify]);

  useEffect(() => {
    if (!role) return;
    let active = true;
    fetch(`/api/jobs?roleId=${encodeURIComponent(role.id)}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setLiveJobs([]);
          setLiveSource('');
          setLiveNote(data.error || 'Could not load live remote jobs right now.');
          return;
        }
        setLiveJobs(Array.isArray(data.listings) ? data.listings : []);
        setLiveSource(data.isLive ? data.source : '');
        setLiveNote(!data.isLive && data.message ? data.message : '');
      })
      .catch(() => {
        if (!active) return;
        setLiveJobs([]);
        setLiveSource('');
        setLiveNote('Live remote job feeds are unavailable offline — use the curated search links below.');
      });
    return () => {
      active = false;
    };
  }, [role]);

  if (!role) {
    return (
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-8 text-center space-y-3">
        <p className="text-stone-700 dark:text-stone-300 font-medium">
          Pick a target role first to see live &amp; curated job openings.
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

  const readiness = getReadinessScore();
  const verifiedSkills = skills.filter(
    (s) => s.proofLevel === 'quiz_verified' || s.proofLevel === 'project_backed'
  );
  const remainingSkills = skills.filter(
    (s) => s.proofLevel === 'none' || s.proofLevel === 'claimed'
  );

  const pitch = buildOutreachPitch({
    profile,
    roleTitle: role.title,
    readinessScore: readiness,
    skills,
    projects,
  });

  const allJobs = role.jobOpenings || [];
  const filteredJobs =
    filter === 'all'
      ? allJobs
      : allJobs.filter((j) => (savedJobs?.[j.applyUrl] || null) === filter);

  const filteredLive =
    filter === 'all'
      ? liveJobs
      : liveJobs.filter((j) => (savedJobs?.[j.applyUrl] || null) === filter);

  const handleCopyPitch = async () => {
    try {
      await navigator.clipboard.writeText(pitch);
      notify('Outreach pitch copied to clipboard!', 'success');
    } catch {
      notify('Could not access clipboard. Select and copy the text manually.', 'error');
    }
  };

  const renderStatusButtons = (url: string, title: string) => {
    const currentStatus = savedJobs?.[url] || null;
    return (
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(STATUS_META) as JobApplicationStatus[]).map((st) => {
          const meta = STATUS_META[st];
          const Icon = meta.icon;
          const active = currentStatus === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => {
                const next = active ? null : st;
                setJobStatus(url, next);
                notify(
                  next
                    ? `Marked "${title}" as ${meta.label}.`
                    : `Cleared tracker tag for "${title}".`,
                  'info'
                );
              }}
              className={`min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg border text-[11px] font-semibold transition cursor-pointer ${
                active
                  ? meta.activeCls
                  : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-400'
              }`}
            >
              <Icon className="w-3 h-3" />
              {meta.label}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full">
            Step 7 · Live Remote Feed &amp; Job Tracker
          </span>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-50 mt-2">
            Apply Smart for {role.title}
          </h2>
          <p className="text-stone-600 dark:text-stone-400 text-sm mt-1">
            Browse live public listings (cached 15 min) + curated search links, track your status locally, and copy a tailored pitch.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setPassportOpen(true)}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-900 dark:text-emerald-200 text-xs font-semibold cursor-pointer"
          >
            <Award className="w-4 h-4" />
            Export Passport
          </button>
          <div className="px-5 py-2.5 rounded-2xl bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-center">
            <div className="text-[10px] uppercase tracking-wider text-amber-300 dark:text-stone-900 font-semibold">
              Your Readiness
            </div>
            <div className="text-2xl font-extrabold">{readiness}%</div>
          </div>
        </div>
      </div>

      {/* Skills Match Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-bold text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Verified Skills You Can Highlight
          </div>
          <div className="flex flex-wrap gap-1.5">
            {verifiedSkills.length > 0 ? (
              verifiedSkills.map((s) => (
                <span
                  key={s.skillId}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-stone-900 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-900 dark:text-emerald-200"
                >
                  {s.skillName}
                </span>
              ))
            ) : (
              <span className="text-xs text-emerald-900/80 dark:text-emerald-200/80">
                Complete the quiz or verify a project to unlock verified skill badges.
              </span>
            )}
          </div>
        </div>

        <div className="bg-amber-50/70 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold text-sm">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            Skills Still In Progress
          </div>
          <div className="flex flex-wrap gap-1.5">
            {remainingSkills.length > 0 ? (
              remainingSkills.map((s) => (
                <span
                  key={s.skillId}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-stone-900 border border-amber-200 dark:border-amber-800 text-xs font-medium text-stone-800 dark:text-stone-200"
                >
                  {s.skillName}
                </span>
              ))
            ) : (
              <span className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                All core role skills verified — apply with confidence!
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'saved', 'applied', 'interviewing'] as const).map((tab) => {
            const combined = [...allJobs.map((j) => j.applyUrl), ...liveJobs.map((j) => j.applyUrl)];
            const count =
              tab === 'all'
                ? combined.length
                : combined.filter((url) => savedJobs?.[url] === tab).length;
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`min-h-[34px] px-3 rounded-full text-xs font-semibold capitalize border transition cursor-pointer ${
                  active
                    ? 'bg-stone-900 dark:bg-amber-500 border-stone-900 dark:border-amber-500 text-white dark:text-stone-950'
                    : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-400'
                }`}
              >
                {tab} ({count})
              </button>
            );
          })}
        </div>
        <button
          type="button"
          disabled={loadingLive}
          onClick={() => fetchLiveJobs(role.id, true)}
          className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-stone-50 dark:hover:bg-stone-800 text-xs font-semibold text-stone-700 dark:text-stone-200 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingLive ? 'animate-spin' : ''}`} />
          Refresh Live Feed
        </button>
      </div>

      {/* Live Remote Openings from Public Feed */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-600" />
            Live Remote Openings
          </h3>
          {liveSource && (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 capitalize">
              Source: {liveSource} (public feed)
            </span>
          )}
        </div>

        {loadingLive && liveJobs.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 animate-pulse"
              />
            ))}
          </div>
        ) : filteredLive.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLive.map((job) => (
              <div
                key={job.id}
                className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-amber-800 dark:text-amber-300 truncate">
                      {job.company}
                    </span>
                    <span className="text-stone-400 shrink-0">{job.publishedAt}</span>
                  </div>
                  <h4 className="font-bold text-sm text-stone-900 dark:text-stone-50 line-clamp-2">
                    {job.title}
                  </h4>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    {job.location}{job.salary ? ` · ${job.salary}` : ''}
                  </p>
                  {job.snippet && (
                    <p className="text-[11px] text-stone-600 dark:text-stone-300 line-clamp-2">
                      {job.snippet}
                    </p>
                  )}
                  {job.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {job.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5 pt-2 border-t border-stone-100 dark:border-stone-800">
                  {renderStatusButtons(job.applyUrl, job.title)}
                  <a
                    href={job.applyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[36px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold transition"
                  >
                    View Listing
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 p-4 text-xs text-stone-600 dark:text-stone-400">
            {liveNote || `No live listings match "${filter}" right now — check the curated search boards below.`}
          </div>
        )}
      </div>

      {/* Curated Job Search Links */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-amber-600" />
            Curated Job Search Links
          </h3>
          <span className="text-[11px] text-stone-500 dark:text-stone-400">
            Launches pre-filtered searches on Unstop, LinkedIn, YC &amp; Wellfound.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {filteredJobs.map((job) => (
            <div
              key={job.applyUrl}
              className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                    <Briefcase className="w-4 h-4" />
                  </span>
                  {savedJobs?.[job.applyUrl] && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200">
                      {savedJobs[job.applyUrl]}
                    </span>
                  )}
                </div>
                <h4 className="font-bold text-base text-stone-900 dark:text-stone-50">
                  {job.title}
                </h4>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {job.companyType} · {job.location}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {job.skills.map((sk) => (
                    <span
                      key={sk}
                      className="text-[11px] px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-stone-100 dark:border-stone-800">
                {renderStatusButtons(job.applyUrl, job.title)}
                <a
                  href={job.applyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[38px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition"
                >
                  Open Search Board
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Copyable Cold Email / LinkedIn Pitch */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">
              Tailored Cold Email / LinkedIn Intro
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
              Auto-filled with your name, readiness ({readiness}%), verified skills, and top shipped project.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyPitch}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Pitch
          </button>
        </div>
        <pre className="whitespace-pre-wrap font-sans text-xs text-stone-800 dark:text-stone-200 bg-stone-50 dark:bg-stone-800/70 border border-stone-200 dark:border-stone-700 rounded-xl p-4 leading-relaxed">
          {pitch}
        </pre>
      </div>

      <SkillPassportModal open={passportOpen} onClose={() => setPassportOpen(false)} />
    </div>
  );
}
