'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Compass, Play, CheckCircle2, ArrowRight, Eye } from 'lucide-react';
import { useCareerStore } from '@/store/useCareerStore';
import rolesData from '@/data/roles.json';
import type { RoleDefinition, RoleId } from '@/types/career';
import InteractiveTestDrive, { hasInteractiveDomainLab } from './InteractiveTestDrive';

const SandpackChallenge = dynamic(() => import('./SandpackChallenge'), {
  ssr: false,
  loading: () => (
    <div className="h-[360px] rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-xs text-stone-500 animate-pulse">
      Loading interactive React sandbox...
    </div>
  ),
});

const ROLES = rolesData as RoleDefinition[];

const RELATED_ROLES: Record<RoleId, RoleId[]> = {
  aiml: ['aiml', 'datascience'],
  datascience: ['datascience', 'aiml', 'product_analyst'],
  fullstack: ['fullstack', 'backend', 'uiux'],
  backend: ['backend', 'fullstack', 'devops'],
  cybersecurity: ['cybersecurity', 'backend', 'devops'],
  devops: ['devops', 'backend', 'cybersecurity'],
  embedded_mech: ['embedded_mech', 'backend', 'devops'],
  medtech: ['medtech', 'pharma_clinical', 'datascience'],
  pharma_clinical: ['pharma_clinical', 'medtech', 'datascience'],
  product_analyst: ['product_analyst', 'finance_analyst', 'digital_marketing'],
  finance_analyst: ['finance_analyst', 'product_analyst', 'datascience'],
  digital_marketing: ['digital_marketing', 'product_analyst', 'uiux'],
  uiux: ['uiux', 'digital_marketing', 'fullstack'],
};

export default function Step2TestDrive() {
  const {
    profile,
    recommendations,
    recommendationsFallback,
    selectTargetRole,
    setStep,
  } = useCareerStore();

  const [showAllRoles, setShowAllRoles] = useState(false);
  const [activeTestDriveRole, setActiveTestDriveRole] = useState<RoleId>(
    profile.targetRoleId || recommendations[0]?.roleId || 'fullstack'
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [checkedScenario, setCheckedScenario] = useState(false);

  const activeRole = ROLES.find((r) => r.id === activeTestDriveRole) || ROLES[0];

  const selectedIds = profile.selectedRoleIds?.length
    ? profile.selectedRoleIds
    : profile.targetRoleId
      ? RELATED_ROLES[profile.targetRoleId] || [profile.targetRoleId]
      : [];

  const visibleRoles = showAllRoles
    ? ROLES
    : selectedIds.length > 0
      ? ROLES.filter((r) => selectedIds.includes(r.id))
      : ROLES;

  const gridClass =
    visibleRoles.length === 1
      ? 'grid grid-cols-1 max-w-lg gap-4'
      : visibleRoles.length === 2
        ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4';

  const handleLockRole = (roleId: RoleId) => {
    selectTargetRole(roleId);
    setStep(3);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 rounded-full">
            Step 2 · Career Test Drive
          </span>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-50 mt-2">
            Test-drive a role before you commit
          </h2>
          <p className="text-stone-600 dark:text-stone-400 text-sm mt-1">
            Explore AI-matched paths, try a 10-minute real task, then lock 1 target role for your quiz &amp; roadmap.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAllRoles((v) => !v)}
          className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-100 text-xs font-semibold cursor-pointer shrink-0"
        >
          <Eye className="w-4 h-4" />
          {showAllRoles ? 'Show Relevant Only' : `Explore All ${ROLES.length} Roles`}
        </button>
      </div>

      {/* Recommendations or Relevant / All Roles */}
      {!showAllRoles && profile.goalUnsure && recommendations.length > 0 ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-600" />
              Recommended For You
            </h3>
            {recommendationsFallback && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200">
                Sample plan (Offline fallback)
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendations.map((rec) => {
              const isSelected = activeTestDriveRole === rec.roleId;
              return (
                <div
                  key={rec.roleId}
                  className={`bg-white dark:bg-stone-900 rounded-2xl p-5 border transition flex flex-col justify-between ${
                    isSelected
                      ? 'border-amber-500 ring-2 ring-amber-200 dark:ring-amber-900/60 shadow-sm'
                      : 'border-stone-200 dark:border-stone-800 hover:border-stone-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        {rec.matchPercent}% Fit
                      </span>
                    </div>
                    <h4 className="font-bold text-lg text-stone-900 dark:text-stone-50">
                      {rec.title}
                    </h4>
                    <p className="text-xs text-stone-600 dark:text-stone-400 mt-1.5 leading-relaxed">
                      {rec.reason}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {rec.starterSkills.map((sk) => (
                        <span
                          key={sk}
                          className="text-[11px] px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-stone-100 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTestDriveRole(rec.roleId);
                        setSelectedOption(null);
                        setCheckedScenario(false);
                      }}
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 text-xs font-semibold text-stone-800 dark:text-stone-200 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 text-amber-600" />
                      Test Drive
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLockRole(rec.roleId)}
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-xs font-semibold text-white dark:text-stone-950 cursor-pointer"
                    >
                      Lock Role
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className={gridClass}>
          {visibleRoles.map((role) => {
            const isSelected = activeTestDriveRole === role.id;
            const compareIdx = selectedIds.indexOf(role.id);
            return (
              <div
                key={role.id}
                className={`bg-white dark:bg-stone-900 rounded-2xl p-5 border transition flex flex-col justify-between ${
                  isSelected
                    ? 'border-amber-500 ring-2 ring-amber-200 dark:ring-amber-900/60 shadow-sm'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-base text-stone-900 dark:text-stone-50">
                      {role.title}
                    </h4>
                    {!showAllRoles && compareIdx !== -1 && selectedIds.length > 1 && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          compareIdx === 0
                            ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200'
                            : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {compareIdx === 0 ? 'Primary' : 'Compare'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">{role.tagline}</p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-2">
                    {role.avgDemand}
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-stone-100 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTestDriveRole(role.id);
                      setSelectedOption(null);
                      setCheckedScenario(false);
                    }}
                    className="flex-1 min-h-[40px] px-2.5 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 text-xs font-semibold text-stone-800 dark:text-stone-200 cursor-pointer"
                  >
                    Test Drive
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLockRole(role.id)}
                    className="flex-1 min-h-[40px] px-2.5 rounded-xl bg-stone-900 dark:bg-amber-500 hover:bg-stone-800 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs font-semibold cursor-pointer"
                  >
                    Select →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Career Test Drive Arena */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
              Live Career Test Drive · {activeRole.title}
            </span>
            <h3 className="text-lg font-bold text-stone-900 dark:text-stone-50 mt-0.5">
              {activeRole.testDrive.title}
            </h3>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
              {activeRole.testDrive.prompt}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleLockRole(activeRole.id)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            Lock {activeRole.title} &amp; Start Quiz
          </button>
        </div>

        {activeRole.testDrive.type === 'sandpack' && activeRole.testDrive.sandpackFiles ? (
          <div className="space-y-2">
            <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Interactive React Code Challenge — edit <code className="font-mono text-amber-700 dark:text-amber-400">App.js</code> on the left to fix the bug. If the preview takes a moment to start, click the refresh icon inside the preview toolbar.
            </div>
            <div className="sandpack-clean relative z-0 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700 bg-white">
              <SandpackChallenge files={activeRole.testDrive.sandpackFiles} />
            </div>
          </div>
        ) : hasInteractiveDomainLab(activeRole.id) && !activeRole.testDrive.scenarioCode ? (
          <InteractiveTestDrive roleId={activeRole.id} />
        ) : (
          <div className="space-y-4">
            {hasInteractiveDomainLab(activeRole.id) && (
              <div className="pb-4 border-b border-stone-200 dark:border-stone-800">
                <InteractiveTestDrive roleId={activeRole.id} />
              </div>
            )}
            {activeRole.testDrive.scenarioCode && (
              <pre className="p-4 rounded-xl bg-stone-900 text-amber-100 text-xs overflow-x-auto font-mono">
                {activeRole.testDrive.scenarioCode}
              </pre>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeRole.testDrive.scenarioOptions?.map((opt, idx) => {
                const isChosen = selectedOption === idx;
                const isCorrect = idx === activeRole.testDrive.scenarioCorrectIndex;
                let style =
                  'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:border-stone-400 text-stone-800 dark:text-stone-200';
                if (checkedScenario) {
                  if (isCorrect)
                    style =
                      'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 font-semibold';
                  else if (isChosen)
                    style =
                      'border-rose-400 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200';
                } else if (isChosen) {
                  style =
                    'border-stone-900 dark:border-amber-500 bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedOption(idx);
                      setCheckedScenario(false);
                    }}
                    className={`min-h-[44px] p-3.5 rounded-xl border text-left text-xs transition cursor-pointer ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Hint: {activeRole.testDrive.hint}
              </p>
              <button
                type="button"
                disabled={selectedOption === null}
                onClick={() => setCheckedScenario(true)}
                className="min-h-[40px] px-4 rounded-xl bg-stone-900 dark:bg-amber-500 text-white dark:text-stone-950 text-xs font-semibold hover:bg-stone-800 dark:hover:bg-amber-400 disabled:bg-stone-200 dark:disabled:bg-stone-800 disabled:text-stone-400 dark:disabled:text-stone-500 disabled:cursor-not-allowed cursor-pointer"
              >
                Check My Instinct
              </button>
            </div>
            {checkedScenario && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-stone-800 dark:text-stone-200">
                <span className="font-bold">Mentor Note: </span>
                {activeRole.testDrive.scenarioExplanation}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
