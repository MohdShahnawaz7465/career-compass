'use client';

import { useState } from 'react';
import { Sparkles, FileText, Briefcase, ArrowRight, UserCheck, AlertCircle, Upload, Search } from 'lucide-react';
import { useCareerStore } from '@/store/useCareerStore';
import rolesData from '@/data/roles.json';
import type { RoleDefinition, RoleField, RoleId } from '@/types/career';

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
  'UI/UX & Design',
  'Backend & Cloud',
  'Building Products',
];

const DEGREE_GROUPS: {
  label: string;
  field: RoleField | 'All Fields';
  courses: string[];
}[] = [
  {
    label: 'Engineering & Computer Applications',
    field: 'Engineering & Tech',
    courses: ['B.Tech / B.E', 'M.Tech', 'BCA', 'MCA', 'B.Sc IT / CS', 'Diploma'],
  },
  {
    label: 'Management & Commerce',
    field: 'Business & Finance',
    courses: ['BBA', 'MBA', 'B.Com', 'M.Com'],
  },
  {
    label: 'Medical & Pharmacy',
    field: 'Medical & Healthcare',
    courses: ['MBBS', 'B.Pharma', 'M.Pharma', 'B.Sc Nursing / Biotech', 'BDS / BAMS'],
  },
  {
    label: 'Design, Arts & Others',
    field: 'Design & Creative',
    courses: ['B.Des', 'BA / MA', 'Other'],
  },
];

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

  const [auditing, setAuditing] = useState(false);
  const [auditInfo, setAuditInfo] = useState<{
    extractedSkills: string[];
    experienceLevel: string;
    missingProofWarnings: string[];
    isFallback?: boolean;
  } | null>(null);

  const [matchingJD, setMatchingJD] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [roleSearch, setRoleSearch] = useState<string>('');
  const [selectedField, setSelectedField] = useState<'All Fields' | RoleField>('All Fields');

  const handleResumeFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
      }
    } finally {
      setAuditing(false);
    }
  };

  const toggleTargetRole = (roleId: RoleId) => {
    const current = profile.selectedRoleIds || (profile.targetRoleId ? [profile.targetRoleId] : []);
    let next: RoleId[];
    if (current.includes(roleId)) {
      next = current.filter((id) => id !== roleId);
    } else if (current.length >= 3) {
      next = [...current.slice(1), roleId];
    } else {
      next = [...current, roleId];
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
    try {
      const res = await fetch('/api/ai/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText: profile.resumeText }),
      });
      const data = await res.json();
      setAuditInfo(data);
    } finally {
      setAuditing(false);
    }
  };

  const handleJDMatch = async () => {
    if (!profile.jdText.trim()) return;
    setMatchingJD(true);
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
      setJDMatch(data);
    } finally {
      setMatchingJD(false);
    }
  };

  const handleContinue = async () => {
    setDiscovering(true);
    try {
      const res = await fetch('/api/ai/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'discover',
          education: profile.education,
          interests: profile.interests,
          resumeText: profile.resumeText,
        }),
      });
      const data = await res.json();
      if (data.recommendations) {
        setRecommendations(data.recommendations, data.isFallback);
      }
      if (!profile.goalUnsure && profile.targetRoleId) {
        selectTargetRole(profile.targetRoleId, auditInfo?.extractedSkills || []);
      }
      setStep(2);
    } finally {
      setDiscovering(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Try Sample Student */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-stone-200 rounded-2xl p-6 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
            Step 1 · Where Do I Stand?
          </span>
          <h2 className="text-2xl font-bold text-stone-900 mt-2">
            Let&apos;s map your honest starting point
          </h2>
          <p className="text-stone-600 text-sm mt-1">
            No login needed — everything saves automatically in your browser.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSampleStudent}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-sm font-medium transition cursor-pointer shrink-0"
        >
          <UserCheck className="w-4 h-4" />
          Try Sample Student
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Core Profile */}
        <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-5">
          <h3 className="font-semibold text-lg text-stone-900">Your Background & Time</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Your Name</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => updateProfile({ name: e.target.value })}
                placeholder="e.g. Aarav Sharma"
                className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Course / Degree & Stream</label>
              <div className="flex gap-2">
                <select
                  value={
                    DEGREE_GROUPS.flatMap((g) => g.courses).find((c) =>
                      profile.education.startsWith(c)
                    ) || ''
                  }
                  onChange={(e) => {
                    const deg = e.target.value;
                    if (!deg) return;
                    const matchedGroup = DEGREE_GROUPS.find((g) => g.courses.includes(deg));
                    const nextField = matchedGroup?.field || 'All Fields';
                    setSelectedField(nextField);
                    if (deg === 'Other') {
                      setSelectedField('All Fields');
                      updateProfile({ education: '', selectedRoleIds: [], targetRoleId: null, goalUnsure: true });
                    } else {
                      updateProfile({
                        education: `${deg}, 2nd Year`,
                        selectedRoleIds: [],
                        targetRoleId: null,
                        goalUnsure: true,
                      });
                    }
                  }}
                  className="w-1/2 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-xs font-medium"
                >
                  <option value="">Select Course...</option>
                  {DEGREE_GROUPS.map((grp) => (
                    <optgroup key={grp.label} label={grp.label}>
                      {grp.courses.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <input
                  type="text"
                  value={profile.education}
                  onChange={(e) => updateProfile({ education: e.target.value })}
                  placeholder="Year / Branch (e.g. MCA, 1st Yr)"
                  className="w-1/2 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-xs"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-2">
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
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                      active
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Weekly Learning Hours: <span className="font-bold text-stone-900">{profile.weeklyHours}h/wk</span>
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
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Target Timeline: <span className="font-bold text-stone-900">{profile.targetWeeks} weeks</span>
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

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="block text-xs font-medium text-stone-600">
                Target Career Goal (Pick up to 3 · {ROLES.length} tracks)
              </label>
              <div className="relative w-48">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={roleSearch}
                  onChange={(e) => setRoleSearch(e.target.value)}
                  placeholder="Search role or field..."
                  className="w-full pl-8 pr-2.5 py-1 rounded-lg border border-stone-200 bg-stone-50 text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
              </div>
            </div>
            {/* Field Preference Filter Pills */}
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {FIELD_FILTERS.map((fld) => (
                <button
                  key={fld}
                  type="button"
                  onClick={() => setSelectedField(fld)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                    selectedField === fld
                      ? 'bg-amber-100 border-amber-400 text-amber-950'
                      : 'bg-stone-50 border-stone-200 text-stone-600 hover:border-stone-400'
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
                className={`p-3 rounded-xl border text-left text-xs transition cursor-pointer ${
                  profile.goalUnsure
                    ? 'border-amber-500 bg-amber-50 text-amber-950 font-semibold'
                    : 'border-stone-200 hover:border-stone-300 text-stone-700'
                }`}
              >
                Not sure yet — help me discover
              </button>
              {ROLES.filter((r) => {
                const matchesField =
                  selectedField === 'All Fields' || r.field === selectedField;
                const matchesQuery = `${r.title} ${r.field} ${r.tagline}`
                  .toLowerCase()
                  .includes(roleSearch.toLowerCase());
                return matchesField && matchesQuery;
              }).map((r) => {
                const selectedList =
                  profile.selectedRoleIds || (profile.targetRoleId ? [profile.targetRoleId] : []);
                const isSelected = !profile.goalUnsure && selectedList.includes(r.id as RoleId);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleTargetRole(r.id as RoleId)}
                    className={`p-3 rounded-xl border text-left text-xs transition cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'border-stone-900 bg-stone-900 text-white font-semibold'
                        : 'border-stone-200 hover:border-stone-300 text-stone-700'
                    }`}
                  >
                    <span>{r.title}</span>
                    {isSelected && <span className="text-[10px] text-amber-300">✓</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Resume Auto-Audit & JD Matcher */}
        <div className="space-y-6">
          {/* Resume Upload & Paste */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-base text-stone-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-600" />
                Resume Upload or Paste
              </h3>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadedFileName ? uploadedFileName.slice(0, 16) : 'Upload Resume'}
                  <input
                    type="file"
                    accept=".txt,.md,.pdf,.doc,.docx"
                    onChange={handleResumeFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleResumeAudit}
                  disabled={auditing || !profile.resumeText.trim()}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
            />
            {auditInfo && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-stone-900">
                    Claimed Skills ({auditInfo.experienceLevel})
                  </span>
                  {auditInfo.isFallback && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">
                      Sample plan (Offline fallback)
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {auditInfo.extractedSkills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-stone-800 font-medium"
                    >
                      {sk} (Claimed)
                    </span>
                  ))}
                </div>
                {auditInfo.missingProofWarnings.map((w, i) => (
                  <p key={i} className="text-amber-900 flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    {w}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* JD Matcher */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-stone-900 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-emerald-600" />
                Optional: JD Matcher
              </h3>
              <button
                type="button"
                onClick={handleJDMatch}
                disabled={matchingJD || !profile.jdText.trim()}
                className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 disabled:opacity-40 cursor-pointer"
              >
                {matchingJD ? 'Matching...' : 'Check JD Match'}
              </button>
            </div>
            <textarea
              rows={2}
              value={profile.jdText}
              onChange={(e) => updateProfile({ jdText: e.target.value })}
              placeholder="Paste any internship or job description to see your instant match % and missing gaps..."
              className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400 text-sm"
            />
            {jdMatch && (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-900 text-sm">
                    {jdMatch.matchPercent}% JD Match
                  </span>
                  <div className="flex items-center gap-2">
                    {jdMatch.isFallback && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">
                        Sample plan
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
                <p className="text-stone-700">{jdMatch.summary}</p>
                <p className="text-rose-700 font-medium">
                  Missing: {jdMatch.missingSkills.join(', ')}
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
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-semibold text-sm shadow-sm transition cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          {discovering ? 'Analyzing Your Profile...' : 'Continue to Career Test Drive'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
