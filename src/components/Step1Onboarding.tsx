'use client';

import { useState } from 'react';
import {
  Sparkles,
  FileText,
  Briefcase,
  ArrowRight,
  AlertCircle,
  Upload,
  Search,
  CheckCircle2,
  Compass,
} from 'lucide-react';
import { useCareerStore } from '@/store/useCareerStore';
import rolesData from '@/data/roles.json';
import type { RoleDefinition, RoleField, RoleId } from '@/types/career';
import HeroBanner from './HeroBanner';
import { computeJdDiff } from '@/lib/jdDiff';
import { useToast } from './ToastProvider';

const ROLES = rolesData as RoleDefinition[];

const FIELD_FILTERS: ('All Fields' | RoleField)[] = [
  'All Fields',
  'Engineering & Tech',
  'Medical & Healthcare',
  'Business & Finance',
  'Design & Creative',
];

const INTEREST_OPTIONS = [
  'Web Apps',
  'AI & Problem Solving',
  'Data & Analytics',
  'Healthcare & Biotech',
  'Business & Finance',
  'Marketing & Growth',
  'UI/UX & Design',
  'Backend & Cloud',
  'Hardware & Robotics',
  'Building Products',
];

const STREAM_OPTIONS: { label: string; field: RoleField | 'All Fields' }[] = [
  { label: 'Engineering & Tech', field: 'Engineering & Tech' },
  { label: 'Medical & Healthcare', field: 'Medical & Healthcare' },
  { label: 'Business & Finance', field: 'Business & Finance' },
  { label: 'Design & Creative', field: 'Design & Creative' },
  { label: 'Other', field: 'All Fields' },
];

const ALLOWED_EXTS = ['.pdf', '.txt', '.md'];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export default function Step1Onboarding() {
  const {
    profile,
    updateProfile,
    loadSampleStudent,
    selectTargetRole,
    setRecommendations,
    setJDMatch,
    jdMatch,
    setStep,
  } = useCareerStore();
  const { notify } = useToast();

  const [auditing, setAuditing] = useState(false);
  const [auditError, setAuditError] = useState('');
  const [auditInfo, setAuditInfo] = useState<{
    extractedSkills: string[];
    experienceLevel: string;
    missingProofWarnings: string[];
    isFallback?: boolean;
  } | null>(null);

  const [matchingJD, setMatchingJD] = useState(false);
  const [jdError, setJdError] = useState('');
  const [discovering, setDiscovering] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [roleSearch, setRoleSearch] = useState<string>('');
  const [selectedField, setSelectedField] = useState<'All Fields' | RoleField>('All Fields');

  const selectedList =
    profile.selectedRoleIds || (profile.targetRoleId ? [profile.targetRoleId] : []);

  const handleLoadSample = () => {
    loadSampleStudent();
    setSelectedField('Engineering & Tech');
    setUploadedFileName('');
    setAuditError('');
    setJdError('');
    setAuditInfo({
      extractedSkills: ['HTML', 'CSS', 'JavaScript', 'Git', 'C++'],
      experienceLevel: 'Beginner',
      missingProofWarnings: [
        'Sample resume lists skills without linked GitHub projects — verify them in Step 3.',
      ],
      isFallback: true,
    });
    notify('Loaded sample student (Aarav Sharma). Ready to explore!', 'success');
    const target = document.getElementById('onboarding-form');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleResumeFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAuditError('');
    const lower = file.name.toLowerCase();
    const validExt = ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      const msg = 'Unsupported file type. Upload a PDF, TXT, or MD resume (or paste text below).';
      setAuditError(msg);
      notify(msg, 'error');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      const msg = 'File exceeds 5 MB limit. Please upload a smaller PDF or paste your summary.';
      setAuditError(msg);
      notify(msg, 'error');
      return;
    }

    setUploadedFileName(file.name);
    setAuditing(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/ai/parse-resume', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Could not read that resume file. Try pasting your text instead.';
        setAuditError(msg);
        notify(msg, 'error');
        return;
      }
      if (data.cleanSummaryText) {
        updateProfile({ resumeText: data.cleanSummaryText });
      }
      if (data.extractedSkills) {
        setAuditInfo({
          extractedSkills: data.extractedSkills,
          experienceLevel: data.experienceLevel || 'Beginner',
          missingProofWarnings: data.missingProofWarnings || [],
          isFallback: data.isFallback,
        });
        notify(`Extracted ${data.extractedSkills.length} claimed skills from ${file.name}.`, 'success');
      }
    } catch {
      const msg = 'Network error while reading resume file. Please try again.';
      setAuditError(msg);
      notify(msg, 'error');
    } finally {
      setAuditing(false);
    }
  };

  const toggleTargetRole = (roleId: RoleId) => {
    let next: RoleId[];
    if (selectedList.includes(roleId)) {
      next = selectedList.filter((id) => id !== roleId);
    } else if (selectedList.length >= 3) {
      next = [...selectedList.slice(1), roleId];
    } else {
      next = [...selectedList, roleId];
    }
    updateProfile({
      goalUnsure: next.length === 0,
      selectedRoleIds: next,
      targetRoleId: next[0] || null,
    });
  };

  const toggleInterest = (interest: string) => {
    const exists = profile.interests.includes(interest);
    updateProfile({
      interests: exists
        ? profile.interests.filter((i) => i !== interest)
        : [...profile.interests, interest],
    });
  };

  const handleResumeAudit = async () => {
    if (!profile.resumeText.trim()) return;
    setAuditing(true);
    setAuditError('');
    try {
      const res = await fetch('/api/ai/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText: profile.resumeText }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Skill extraction failed. Please try again.';
        setAuditError(msg);
        notify(msg, 'error');
        return;
      }
      setAuditInfo(data);
      notify('Extracted claimed skills from your summary.', 'success');
    } catch {
      const msg = 'Network error while auditing your resume. Please try again.';
      setAuditError(msg);
      notify(msg, 'error');
    } finally {
      setAuditing(false);
    }
  };

  const handleJDMatch = async () => {
    if (!profile.jdText.trim()) return;
    setMatchingJD(true);
    setJdError('');
    try {
      const res = await fetch('/api/ai/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'jd',
          resumeText: profile.resumeText,
          jdText: profile.jdText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Could not analyze that job description right now.';
        setJdError(msg);
        notify(msg, 'error');
        return;
      }
      setJDMatch(data);
      notify(`JD match complete: ${data.matchPercent}% overlap.`, 'success');
    } catch {
      const msg = 'Network error while matching job description. Please try again.';
      setJdError(msg);
      notify(msg, 'error');
    } finally {
      setMatchingJD(false);
    }
  };

  const handleContinue = async () => {
    setDiscovering(true);
    try {
      if (profile.goalUnsure || !profile.targetRoleId) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);
        try {
          const res = await fetch('/api/ai/discover', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              mode: 'discover',
              education: profile.education,
              interests: profile.interests,
              resumeText: profile.resumeText,
            }),
          });
          clearTimeout(timer);
          if (res.ok) {
            const data = await res.json();
            if (data.recommendations) {
              setRecommendations(data.recommendations, data.isFallback);
            }
          } else {
            notify('Using role explorer directly while AI recommendations are busy.', 'info');
          }
        } catch {
          clearTimeout(timer);
          notify('Moved ahead to Test Drive — AI discovery timed out.', 'info');
        }
      } else {
        selectTargetRole(profile.targetRoleId, auditInfo?.extractedSkills || []);
      }
    } finally {
      setDiscovering(false);
      setStep(2);
    }
  };

  const filteredRoles = ROLES.filter((r) => {
    const matchesField = selectedField === 'All Fields' || r.field === selectedField;
    const matchesQuery = `${r.title} ${r.field} ${r.tagline}`
      .toLowerCase()
      .includes(roleSearch.toLowerCase());
    return matchesField && matchesQuery;
  });

  const activeStreamValue =
    STREAM_OPTIONS.find((s) => s.field === selectedField && s.label !== 'Other')?.label || '';

  return (
    <div className="space-y-6">
      <HeroBanner onLoadSample={handleLoadSample} />

      <div id="onboarding-form" className="scroll-mt-28 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left: Core Profile */}
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                Step 1 · Where Do I Stand?
              </span>
              <h2 className="font-bold text-lg text-stone-900 dark:text-stone-50 mt-0.5">
                Your Background &amp; Time
              </h2>
            </div>
            <span className="text-[11px] text-stone-500 dark:text-stone-400">
              Auto-saved locally
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="student-name"
                className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1"
              >
                Your Name
              </label>
              <input
                id="student-name"
                type="text"
                value={profile.name}
                onChange={(e) => updateProfile({ name: e.target.value })}
                placeholder="e.g. Aarav Sharma"
                className="w-full min-h-[42px] px-3.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
              />
            </div>

            {/* Clean weighted Stream + Degree fields (prevents Degree/Year truncation) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <label
                  htmlFor="field-stream"
                  className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1"
                >
                  Field / Stream
                </label>
                <select
                  id="field-stream"
                  value={activeStreamValue}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) {
                      setSelectedField('All Fields');
                      return;
                    }
                    const matched = STREAM_OPTIONS.find((s) => s.label === val);
                    setSelectedField(matched?.field || 'All Fields');
                    if (val === 'Other') {
                      updateProfile({ education: '', selectedRoleIds: [], targetRoleId: null, goalUnsure: true });
                    } else {
                      updateProfile({
                        education: profile.education || val,
                        selectedRoleIds: [],
                        targetRoleId: null,
                        goalUnsure: true,
                      });
                    }
                  }}
                  className="w-full h-[42px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                >
                  <option value="">All Streams...</option>
                  {STREAM_OPTIONS.map((s) => (
                    <option key={s.label} value={s.label}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-7">
                <label
                  htmlFor="degree-year"
                  className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1"
                >
                  Degree / Year
                </label>
                <input
                  id="degree-year"
                  type="text"
                  value={profile.education}
                  onChange={(e) => updateProfile({ education: e.target.value })}
                  placeholder="e.g. B.Tech 3rd Year"
                  className="w-full h-[42px] px-3.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
              What excites you? (Pick 1–3)
            </label>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((item) => {
                const active = profile.interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleInterest(item)}
                    className={`min-h-[36px] px-3 rounded-full text-xs font-medium border transition cursor-pointer ${
                      active
                        ? 'bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 border-stone-900 dark:border-amber-500'
                        : 'bg-stone-50 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border-stone-200 dark:border-stone-700 hover:border-stone-400'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                Weekly Learning Hours:{' '}
                <span className="font-bold text-stone-900 dark:text-stone-100">
                  {profile.weeklyHours}h/wk
                </span>
              </label>
              <input
                type="range"
                min={3}
                max={30}
                value={profile.weeklyHours}
                onChange={(e) => updateProfile({ weeklyHours: Number(e.target.value) })}
                className="w-full accent-amber-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                Target Timeline:{' '}
                <span className="font-bold text-stone-900 dark:text-stone-100">
                  {profile.targetWeeks} weeks
                </span>
              </label>
              <input
                type="range"
                min={4}
                max={24}
                step={2}
                value={profile.targetWeeks}
                onChange={(e) => updateProfile({ targetWeeks: Number(e.target.value) })}
                className="w-full accent-amber-600"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400">
                Compare up to 3 Career Goals ({ROLES.length} tracks)
              </label>
              <div className="relative w-full sm:w-48">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={roleSearch}
                  onChange={(e) => setRoleSearch(e.target.value)}
                  placeholder="Search role..."
                  className="w-full min-h-[36px] pl-8 pr-2.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FIELD_FILTERS.map((fld) => (
                <button
                  key={fld}
                  type="button"
                  onClick={() => setSelectedField(fld)}
                  className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                    selectedField === fld
                      ? 'bg-amber-100 dark:bg-amber-900/60 border-amber-400 dark:border-amber-600 text-amber-950 dark:text-amber-100'
                      : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-400'
                  }`}
                >
                  {fld}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  updateProfile({
                    goalUnsure: true,
                    targetRoleId: null,
                    selectedRoleIds: [],
                  })
                }
                className={`min-h-[44px] p-3 rounded-xl border text-left text-xs transition cursor-pointer ${
                  profile.goalUnsure
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-200 font-semibold'
                    : 'border-stone-200 dark:border-stone-700 hover:border-stone-300 text-stone-700 dark:text-stone-300'
                }`}
              >
                Not sure yet — help me discover
              </button>
              {filteredRoles.map((r) => {
                const idx = selectedList.indexOf(r.id as RoleId);
                const isSelected = !profile.goalUnsure && idx !== -1;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleTargetRole(r.id as RoleId)}
                    className={`min-h-[44px] p-3 rounded-xl border text-left text-xs transition cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'border-stone-900 dark:border-amber-500 bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 font-semibold'
                        : 'border-stone-200 dark:border-stone-700 hover:border-stone-300 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <span className="truncate">{r.title}</span>
                    {isSelected && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md shrink-0 font-bold ${
                          idx === 0
                            ? 'bg-amber-400 text-stone-950'
                            : 'bg-white/20 dark:bg-stone-900/20 text-white dark:text-stone-950'
                        }`}
                      >
                        {idx === 0 ? 'Primary' : 'Compare'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {filteredRoles.length === 0 && (
              <p className="text-xs text-stone-500 italic py-2">
                No tracks match &ldquo;{roleSearch}&rdquo;. Try another keyword or field filter.
              </p>
            )}
          </div>
        </div>

        {/* Right: Resume Auto-Audit + JD Matcher + Selected Tracks Summary */}
        <div className="space-y-6">
          {/* Resume Upload & Paste */}
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-600" />
                  Resume Upload or Paste
                </h3>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                  Accepts PDF, TXT, or MD · Max 5 MB
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-100 text-xs font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadedFileName ? uploadedFileName.slice(0, 14) : 'Upload File'}
                  <input
                    type="file"
                    accept=".pdf,.txt,.md"
                    onChange={handleResumeFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleResumeAudit}
                  disabled={auditing || !profile.resumeText.trim()}
                  className="min-h-[38px] px-3 rounded-lg bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-xs font-semibold hover:bg-stone-800 dark:hover:bg-amber-400 disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 dark:disabled:text-stone-500 disabled:cursor-not-allowed cursor-pointer"
                >
                  {auditing ? 'Auditing...' : 'Auto-Extract Skills'}
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={profile.resumeText}
              onChange={(e) => updateProfile({ resumeText: e.target.value })}
              placeholder="Paste your resume summary, bio, or list skills (e.g. HTML, CSS, JavaScript, Python)..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
            />

            {auditError && (
              <p
                role="alert"
                className="text-xs font-medium text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                {auditError}
              </p>
            )}

            {auditInfo && (
              <div className="bg-amber-50/70 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-stone-900 dark:text-stone-100">
                    Claimed Skills ({auditInfo.experienceLevel})
                  </span>
                  {auditInfo.isFallback && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200">
                      Offline sample
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {auditInfo.extractedSkills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2 py-0.5 rounded-md bg-white dark:bg-stone-900 border border-amber-200 dark:border-amber-800 text-stone-800 dark:text-stone-200 font-medium"
                    >
                      {sk} (Claimed)
                    </span>
                  ))}
                </div>
                {auditInfo.missingProofWarnings.map((w, i) => (
                  <p key={i} className="text-amber-900 dark:text-amber-200 flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    {w}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* JD Matcher */}
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-emerald-600" />
                Optional: JD Matcher
              </h3>
              <button
                type="button"
                onClick={handleJDMatch}
                disabled={matchingJD || !profile.jdText.trim()}
                className="min-h-[38px] px-3 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 dark:disabled:text-stone-500 disabled:cursor-not-allowed cursor-pointer"
              >
                {matchingJD ? 'Matching...' : 'Check JD Match'}
              </button>
            </div>
            <textarea
              rows={3}
              value={profile.jdText}
              onChange={(e) => updateProfile({ jdText: e.target.value })}
              placeholder="Paste any internship or job description to see your instant match % and missing gaps..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:bg-white dark:focus:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-400 text-sm"
            />
            {jdError && (
              <p
                role="alert"
                className="text-xs font-medium text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                {jdError}
              </p>
            )}
            {jdMatch && (
              <div className="bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-3.5 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-emerald-900 dark:text-emerald-200 text-sm">
                    {jdMatch.matchPercent}% JD Match
                  </span>
                  <div className="flex items-center gap-2">
                    {jdMatch.isFallback && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200">
                        Offline sample
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        selectTargetRole(jdMatch.suggestedRoleId, jdMatch.matchedSkills);
                        setStep(3);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-medium hover:bg-emerald-800 cursor-pointer"
                    >
                      Target This Role →
                    </button>
                  </div>
                </div>
                <p className="text-stone-700 dark:text-stone-300">{jdMatch.summary}</p>
                {(() => {
                  const diff = computeJdDiff({
                    matchedSkills: jdMatch.matchedSkills || [],
                    missingSkills: jdMatch.missingSkills || [],
                    jdText: profile.jdText,
                    resumeText: profile.resumeText,
                  });
                  return (
                    <div className="space-y-2 pt-1">
                      <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 transition-all"
                          style={{ width: `${diff.coveragePercent}%` }}
                        />
                      </div>
                      {diff.matched.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-emerald-800 dark:text-emerald-300">Matched:</span>
                          {diff.matched.map((sk) => (
                            <span
                              key={sk}
                              className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 text-emerald-900 dark:text-emerald-100 border border-emerald-200 dark:border-emerald-800 font-medium"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}
                      {diff.missing.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-rose-800 dark:text-rose-300">Missing:</span>
                          {diff.missing.map((sk) => (
                            <span
                              key={sk}
                              className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-900/60 text-rose-900 dark:text-rose-100 border border-rose-200 dark:border-rose-800 font-medium"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}
                      {diff.extractedMissingTokens.length > 0 && (
                        <p className="text-[11px] text-stone-600 dark:text-stone-400">
                          Extra JD keywords not seen in your summary:{' '}
                          <span className="font-mono text-stone-800 dark:text-stone-200">
                            {diff.extractedMissingTokens.join(', ')}
                          </span>
                        </p>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Right-column balance card: Selected Tracks & How Multi-Select Works */}
          <div className="bg-stone-50 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-stone-400">
              <Compass className="w-4 h-4 text-amber-600" />
              Your Step 2 Test-Drive Queue
            </div>
            {profile.goalUnsure || selectedList.length === 0 ? (
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                Unsure which role fits best? Clicking Continue will suggest <strong>3 AI-matched roles</strong> based on your stream, interests, and resume — then you can test-drive them before locking one.
              </p>
            ) : (
              <div className="space-y-2">
                {selectedList.map((id, idx) => {
                  const roleObj = ROLES.find((r) => r.id === id);
                  if (!roleObj) return null;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                          {roleObj.title}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          idx === 0
                            ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200'
                            : 'bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {idx === 0 ? 'Primary' : 'Compare in Step 2'}
                      </span>
                    </div>
                  );
                })}
                <p className="text-[11px] text-stone-500 dark:text-stone-400 pt-1">
                  Compare all selected roles in Step 2 Test Drive, then lock your final 1 role for your quiz &amp; roadmap.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Continue CTA */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleContinue}
          disabled={discovering}
          className="min-h-[46px] inline-flex items-center gap-2 px-6 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 font-semibold text-sm shadow-sm transition cursor-pointer disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed"
        >
          <Sparkles className="w-4 h-4 text-amber-400 dark:text-stone-950" />
          {discovering ? 'Analyzing Your Profile...' : 'Continue to Career Test Drive'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
