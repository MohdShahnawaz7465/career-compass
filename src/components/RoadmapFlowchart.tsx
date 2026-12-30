'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  type Node,
  type Edge,
} from '@xyflow/react';
import { CheckSquare, Square, Sparkles } from 'lucide-react';
import type { RoadmapWeek } from '@/types/career';

const PHASE_PALETTE = [
  { bg: '#EEF2FF', border: '#6366F1', badge: '#4338CA', badgeBg: '#E0E7FF' },
  { bg: '#F5F3FF', border: '#8B5CF6', badge: '#6D28D9', badgeBg: '#EDE9FE' },
  { bg: '#FFFBEB', border: '#F59E0B', badge: '#B45309', badgeBg: '#FEF3C7' },
  { bg: '#ECFEFF', border: '#06B6D4', badge: '#0E7490', badgeBg: '#CFFAFE' },
  { bg: '#FFF1F2', border: '#F43F5E', badge: '#BE123C', badgeBg: '#FFE4E6' },
  { bg: '#F0FDF4', border: '#22C55E', badge: '#15803D', badgeBg: '#DCFCE7' },
];

export default function RoadmapFlowchart({
  weeks,
  selectedWeek,
  onSelectWeek,
  onToggleTask,
}: {
  weeks: RoadmapWeek[];
  selectedWeek: number | null;
  onSelectWeek: (weekNumber: number) => void;
  onToggleTask?: (weekNumber: number, taskId: string) => void;
}) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const activeWeekObj =
    weeks.find((w) => w.weekNumber === selectedWeek) || weeks[0] || null;

  const { nodes, edges } = useMemo(() => {
    const flowNodes: Node[] = weeks.map((w, idx) => {
      const doneCount = w.tasks.filter((t) => t.isDone).length;
      const total = w.tasks.length || 1;
      const allDone = doneCount === total;
      const isSelected = (selectedWeek ?? weeks[0]?.weekNumber) === w.weekNumber;

      const palette = PHASE_PALETTE[idx % PHASE_PALETTE.length];
      const row = isMobile ? idx : Math.floor(idx / 3);
      const colInRow = idx % 3;
      const col = isMobile ? 0 : row % 2 === 0 ? colInRow : 2 - colInRow;

      // Dynamic handles match snake-flow direction so edges never cross backward
      const isRowEnd = !isMobile && colInRow === 2;
      const isRowStart = !isMobile && colInRow === 0 && row > 0;
      const targetPos = isMobile || isRowStart
        ? Position.Top
        : row % 2 === 0
          ? Position.Left
          : Position.Right;
      const sourcePos = isMobile || isRowEnd
        ? Position.Bottom
        : row % 2 === 0
          ? Position.Right
          : Position.Left;

      const bg = allDone ? '#D1FAE5' : palette.bg;
      const border = isSelected
        ? '#1C1917'
        : allDone
          ? '#10B981'
          : palette.border;

      return {
        id: `week-${w.weekNumber}`,
        position: isMobile
          ? { x: 20, y: idx * 135 + 10 }
          : { x: col * 270 + 20, y: row * 155 + 20 },
        sourcePosition: sourcePos,
        targetPosition: targetPos,
        data: {
          weekNumber: w.weekNumber,
          label: (
            <div className="text-left px-1.5 py-1 cursor-pointer">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                  style={{
                    color: allDone ? '#065F46' : palette.badge,
                    background: allDone ? '#A7F3D0' : palette.badgeBg,
                  }}
                >
                  {w.timelineLabel}
                </span>
                <span className="text-[11px] text-stone-600 font-semibold">
                  ~{w.estimatedHours}h
                </span>
              </div>
              <div className="font-bold text-xs text-stone-900 mt-1.5 line-clamp-2">
                {w.learningFocus}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] font-semibold">
                <span style={{ color: allDone ? '#047857' : '#57534E' }}>
                  {allDone ? '✓ Completed' : `${doneCount}/${total} tasks`}
                </span>
                <span className="text-[10px] text-stone-500">
                  {isSelected ? 'Selected ●' : 'Click to edit'}
                </span>
              </div>
              <Handle type="target" position={targetPos} className="opacity-0" />
              <Handle type="source" position={sourcePos} className="opacity-0" />
            </div>
          ),
        },
        style: {
          background: bg,
          border: `${isSelected ? '3px' : '2px'} solid ${border}`,
          borderRadius: 14,
          width: 235,
          boxShadow: isSelected
            ? '0 10px 25px -5px rgba(28, 25, 23, 0.25)'
            : '0 2px 8px rgba(0,0,0,0.05)',
        },
      };
    });

    const flowEdges: Edge[] = weeks.slice(0, -1).map((w, idx) => ({
      id: `edge-${w.weekNumber}-${weeks[idx + 1].weekNumber}`,
      source: `week-${w.weekNumber}`,
      target: `week-${weeks[idx + 1].weekNumber}`,
      animated: true,
      style: {
        stroke: PHASE_PALETTE[idx % PHASE_PALETTE.length].border,
        strokeWidth: 2.5,
      },
    }));

    return { nodes: flowNodes, edges: flowEdges };
  }, [weeks, selectedWeek, isMobile]);

  if (!weeks.length) return null;

  return (
    <div className="space-y-3">
      <div className="h-[380px] sm:h-[340px] w-full rounded-2xl border border-stone-200 dark:border-stone-700 bg-[#FAF8F5] dark:bg-stone-950 overflow-hidden">
        <ReactFlow
          key={`rf-${weeks.length}-${isMobile ? 'm' : 'd'}`}
          nodes={nodes}
          edges={edges}
          fitView
          minZoom={0.25}
          fitViewOptions={{ padding: 0.14 }}
          onNodeClick={(_, node) => {
            const wk = Number((node.data as { weekNumber?: number })?.weekNumber);
            if (wk) onSelectWeek(wk);
          }}
          proOptions={{ hideAttribution: true }}
        >
          <Background gap={16} color="#D6D3D1" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {activeWeekObj && (
        <div className="p-4 rounded-2xl border-2 border-stone-900 dark:border-amber-500 bg-white dark:bg-stone-900 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-900/50 px-2.5 py-0.5 rounded-full">
                {activeWeekObj.timelineLabel}
              </span>
              <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
                {activeWeekObj.learningFocus}
              </h4>
            </div>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              Click tasks below to update flowchart live
            </span>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            {activeWeekObj.suggestedActivity}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {activeWeekObj.tasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => onToggleTask?.(activeWeekObj.weekNumber, task.id)}
                className={`min-h-[42px] flex items-start gap-2 p-2.5 rounded-xl border text-left text-xs transition cursor-pointer ${
                  task.isDone
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                    : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 hover:border-stone-400 text-stone-800 dark:text-stone-100'
                }`}
              >
                {task.isDone ? (
                  <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                )}
                <span className={task.isDone ? 'line-through' : 'font-medium'}>
                  {task.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
