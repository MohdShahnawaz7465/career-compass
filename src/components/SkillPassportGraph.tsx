'use client';

import { useMemo } from 'react';
import { ReactFlow, Background, Controls, type Node, type Edge } from '@xyflow/react';
import type { SkillProofLevel, SkillStatus } from '@/types/career';

const PROOF_STYLES: Record<
  SkillProofLevel,
  { bg: string; border: string; text: string; badge: string }
> = {
  none: {
    bg: '#F5F5F4',
    border: '#D6D3D1',
    text: '#57534E',
    badge: 'Not Verified',
  },
  claimed: {
    bg: '#FEF3C7',
    border: '#F59E0B',
    text: '#92400E',
    badge: 'Claimed (20%)',
  },
  quiz_verified: {
    bg: '#DBEAFE',
    border: '#3B82F6',
    text: '#1E40AF',
    badge: 'Quiz-Verified (60%)',
  },
  project_backed: {
    bg: '#D1FAE5',
    border: '#10B981',
    text: '#065F46',
    badge: 'Project-Backed (100%)',
  },
};

export default function SkillPassportGraph({
  roleTitle,
  skills,
  readinessScore,
}: {
  roleTitle: string;
  skills: SkillStatus[];
  readinessScore: number;
}) {
  const { nodes, edges } = useMemo(() => {
    const rootNode: Node = {
      id: 'role-root',
      position: { x: 260, y: 10 },
      data: {
        label: (
          <div className="text-center px-2 py-1">
            <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
              Target Role
            </div>
            <div className="font-bold text-sm text-white">{roleTitle}</div>
            <div className="text-xs text-emerald-300 font-semibold mt-0.5">
              Readiness: {readinessScore}%
            </div>
          </div>
        ),
      },
      style: {
        background: '#1C1917',
        border: '2px solid #D97706',
        borderRadius: 14,
        width: 220,
      },
    };

    const skillNodes: Node[] = skills.map((s, idx) => {
      const st = PROOF_STYLES[s.proofLevel];
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      return {
        id: s.skillId,
        position: { x: col * 240 + 20, y: 140 + row * 120 },
        data: {
          label: (
            <div className="text-left px-1 py-0.5">
              <div className="font-semibold text-xs text-stone-900">{s.skillName}</div>
              <div className="text-[10px] font-medium mt-1" style={{ color: st.text }}>
                {st.badge} · Weight {s.weight}%
              </div>
            </div>
          ),
        },
        style: {
          background: st.bg,
          border: `2px solid ${st.border}`,
          borderRadius: 12,
          width: 210,
        },
      };
    });

    const skillEdges: Edge[] = skills.map((s) => ({
      id: `e-${s.skillId}`,
      source: 'role-root',
      target: s.skillId,
      animated: s.proofLevel === 'project_backed' || s.proofLevel === 'quiz_verified',
      style: {
        stroke:
          s.proofLevel === 'project_backed'
            ? '#10B981'
            : s.proofLevel === 'quiz_verified'
              ? '#3B82F6'
              : '#A8A29E',
        strokeWidth: 2,
      },
    }));

    return { nodes: [rootNode, ...skillNodes], edges: skillEdges };
  }, [roleTitle, skills, readinessScore]);

  return (
    <div className="h-[340px] w-full rounded-2xl border border-stone-200 dark:border-stone-700 bg-[#FAF8F5] dark:bg-stone-950 overflow-hidden">
      <ReactFlow nodes={nodes} edges={edges} fitView proOptions={{ hideAttribution: true }}>
        <Background gap={18} color="#D6D3D1" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
