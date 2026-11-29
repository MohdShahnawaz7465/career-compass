'use client';

import { useState } from 'react';
import { Sandpack } from '@codesandbox/sandpack-react';
import { Compass, Play, CheckCircle2, ArrowRight, Eye } from 'lucide-react';
import { useCareerStore } from '@/store/useCareerStore';
import rolesData from '@/data/roles.json';
import type { RoleDefinition, RoleId } from '@/types/career';

const ROLES = rolesData as RoleDefinition[];

const RELATED_ROLES: Record<RoleId, RoleId[]> = {
  aiml: ['aiml', 'datascience'],
  datascience: ['datascience', 'aiml'],
  fullstack: ['fullstack', 'backend'],
  backend: ['backend', 'fullstack', 'devops'],
  cybersecurity: ['cybersecurity', 'backend', 'devops'],
  devops: ['devops', 'backend', 'cybersecurity'],
  medtech: ['medtech', 'datascience'],
  product_analyst: ['product_analyst', 'datascience', 'uiux'],
  uiux: ['uiux', 'fullstack', 'product_analyst'],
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

  const handleLockRole = (roleId: RoleId) => {
    selectTargetRole(roleId);
    setStep(3);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-stone-200 rounded-2xl p-6 shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
            Step 2 · Try Karo → Target Chuno
          </span>
          <h2 className="text-2xl font-bold text-stone-900 mt-2">
            Test-drive a role before you commit
          </h2>
          <p className="text-stone-600 text-sm mt-1">
            Explore AI-matched paths, try a 10-minute real task, then lock your target role.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAllRoles((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-semibold cursor-pointer shrink-0"
        >
          <Eye className="w-4 h-4" />
          {showAllRoles ? 'Show Relevant Only' : `Explore All ${ROLES.length} Roles`}
        </button>
      </div>

      {/* Recommendations or Relevant / All Roles */}
      {!showAllRoles && profile.goalUnsure && recommendations.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-700 flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-600" />
              Recommended For You
            </h3>
            {recommendationsFallback && (
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-stone-200 text-stone-700">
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
                  className={`bg-white rounded-2xl p-5 border transition flex flex-col justify-between ${
                    isSelected
                      ? 'border-amber-500 ring-2 ring-amber-200 shadow-sm'
                      : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {rec.matchPercent}% Fit
                      </span>
                    </div>
                    <h4 className="font-bold text-lg text-stone-900">{rec.title}</h4>
                    <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">{rec.reason}</p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {rec.starterSkills.map((sk) => (
                        <span
                          key={sk}
                          className="text-[11px] px-2 py-0.5 rounded-md bg-stone-100 text-stone-700"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-stone-100">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTestDriveRole(rec.roleId);
                        setSelectedOption(null);
                        setCheckedScenario(false);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-semibold text-stone-800 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 text-amber-600" />
                      Test Drive
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLockRole(rec.roleId)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-xs font-semibold text-white cursor-pointer"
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleRoles.map((role) => {
            const isSelected = activeTestDriveRole === role.id;
            return (
              <div
                key={role.id}
                className={`bg-white rounded-2xl p-5 border transition flex flex-col justify-between ${
                  isSelected
                    ? 'border-amber-500 ring-2 ring-amber-200 shadow-sm'
                    : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                <div>
                  <h4 className="font-bold text-base text-stone-900">{role.title}</h4>
                  <p className="text-xs text-stone-600 mt-1">{role.tagline}</p>
                  <p className="text-[11px] text-emerald-700 font-medium mt-2">{role.avgDemand}</p>
                </div>
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTestDriveRole(role.id);
                      setSelectedOption(null);
                      setCheckedScenario(false);
                    }}
                    className="flex-1 px-2.5 py-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-semibold cursor-pointer"
                  >
                    Test Drive
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLockRole(role.id)}
                    className="flex-1 px-2.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer"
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
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
              Live Career Test Drive · {activeRole.title}
            </span>
            <h3 className="text-lg font-bold text-stone-900 mt-0.5">
              {activeRole.testDrive.title}
            </h3>
            <p className="text-sm text-stone-600 mt-1">{activeRole.testDrive.prompt}</p>
          </div>
          <button
            type="button"
            onClick={() => handleLockRole(activeRole.id)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            Lock {activeRole.title} & Start Quiz
          </button>
        </div>

        {activeRole.testDrive.type === 'sandpack' && activeRole.testDrive.sandpackFiles ? (
          <div className="space-y-2">
            <div className="text-xs font-medium text-stone-500">
              Interactive React Code Challenge — fix the code on the left and test the live preview on the right:
            </div>
            <div className="rounded-xl overflow-hidden border border-stone-200">
              <Sandpack
                template="react"
                theme="light"
                files={activeRole.testDrive.sandpackFiles}
                options={{
                  showNavigator: false,
                  editorHeight: 320,
                }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {activeRole.testDrive.scenarioCode && (
              <pre className="p-4 rounded-xl bg-stone-900 text-amber-100 text-xs overflow-x-auto font-mono">
                {activeRole.testDrive.scenarioCode}
              </pre>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeRole.testDrive.scenarioOptions?.map((opt, idx) => {
                const isChosen = selectedOption === idx;
                const isCorrect = idx === activeRole.testDrive.scenarioCorrectIndex;
                let style = 'border-stone-200 bg-stone-50 hover:border-stone-400 text-stone-800';
                if (checkedScenario) {
                  if (isCorrect) style = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                  else if (isChosen) style = 'border-rose-400 bg-rose-50 text-rose-900';
                } else if (isChosen) {
                  style = 'border-stone-900 bg-stone-900 text-white';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSelectedOption(idx);
                      setCheckedScenario(false);
                    }}
                    className={`p-3.5 rounded-xl border text-left text-xs transition cursor-pointer ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-stone-500">Hint: {activeRole.testDrive.hint}</p>
              <button
                type="button"
                disabled={selectedOption === null}
                onClick={() => setCheckedScenario(true)}
                className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
              >
                Check My Instinct
              </button>
            </div>
            {checkedScenario && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-stone-800">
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
