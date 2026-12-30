'use client';

import { useState } from 'react';
import { Activity, Eye, TrendingUp, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { RoleId } from '@/types/career';
import {
  computeScreeningMetrics,
  computeUnitEconomics,
  wcagContrastRatio,
} from '@/lib/domainLabs';

const BUSINESS_ROLES: RoleId[] = ['product_analyst', 'finance_analyst', 'digital_marketing'];
const HEALTH_ROLES: RoleId[] = ['medtech', 'pharma_clinical'];

export function hasInteractiveDomainLab(roleId: RoleId): boolean {
  return (
    BUSINESS_ROLES.includes(roleId) ||
    HEALTH_ROLES.includes(roleId) ||
    roleId === 'uiux'
  );
}

function UnitEconomicsLab() {
  const [arpu, setArpu] = useState(800);
  const [margin, setMargin] = useState(75);
  const [churn, setChurn] = useState(8);
  const [cac, setCac] = useState(4200);

  const res = computeUnitEconomics({
    arpu,
    grossMarginPct: margin,
    monthlyChurnPct: churn,
    cac,
  });

  const badge =
    res.verdict === 'healthy'
      ? { label: 'Sustainable (Scale!)', cls: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700', Icon: CheckCircle2 }
      : res.verdict === 'borderline'
        ? { label: 'Borderline (Tight Margin)', cls: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 border-amber-300 dark:border-amber-700', Icon: AlertTriangle }
        : { label: 'Burning Cash (Fix Retention / CAC)', cls: 'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200 border-rose-300 dark:border-rose-700', Icon: AlertTriangle };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-200">
          <TrendingUp className="w-4 h-4 text-amber-600" />
          Interactive Unit Economics Sandbox
        </span>
        <span className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full border ${badge.cls}`}>
          <badge.Icon className="w-3.5 h-3.5" />
          {badge.label}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-stone-50 dark:bg-stone-800/60 p-4 rounded-xl border border-stone-200 dark:border-stone-700">
        <label className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-stone-600 dark:text-stone-300">Monthly Price (ARPU)</span>
            <strong>₹{arpu}</strong>
          </div>
          <input type="range" min={200} max={3000} step={50} value={arpu} onChange={(e) => setArpu(Number(e.target.value))} className="w-full accent-amber-600" />
        </label>
        <label className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-stone-600 dark:text-stone-300">Gross Margin</span>
            <strong>{margin}%</strong>
          </div>
          <input type="range" min={25} max={95} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full accent-amber-600" />
        </label>
        <label className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-stone-600 dark:text-stone-300">Monthly Churn Rate</span>
            <strong>{churn}%</strong>
          </div>
          <input type="range" min={2} max={20} value={churn} onChange={(e) => setChurn(Number(e.target.value))} className="w-full accent-amber-600" />
        </label>
        <label className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-stone-600 dark:text-stone-300">Acquisition Cost (CAC)</span>
            <strong>₹{cac}</strong>
          </div>
          <input type="range" min={500} max={12000} step={100} value={cac} onChange={(e) => setCac(Number(e.target.value))} className="w-full accent-amber-600" />
        </label>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700">
          <div className="text-[10px] uppercase text-stone-500 font-semibold">Est. LTV</div>
          <div className="text-lg font-extrabold text-stone-900 dark:text-stone-50">₹{res.ltv.toLocaleString('en-IN')}</div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700">
          <div className="text-[10px] uppercase text-stone-500 font-semibold">LTV : CAC</div>
          <div className="text-lg font-extrabold text-amber-700 dark:text-amber-400">{res.ltvCacRatio}×</div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700">
          <div className="text-[10px] uppercase text-stone-500 font-semibold">CAC Payback</div>
          <div className="text-lg font-extrabold text-stone-900 dark:text-stone-50">{res.paybackMonths} mo</div>
        </div>
      </div>

      <p className="text-xs text-stone-600 dark:text-stone-400">
        <strong>Challenge:</strong> Try hitting <strong>LTV:CAC ≥ 3.0×</strong> and <strong>Payback ≤ 12 mo</strong> without raising price — notice how cutting churn from 8% to 4% doubles LTV instantly.
      </p>
    </div>
  );
}

const SWATCH_PRESETS = [
  { label: 'Low Contrast (Bad)', fg: '#A8A29E', bg: '#F5F5F4' },
  { label: 'Amber Alert', fg: '#92400E', bg: '#FEF3C7' },
  { label: 'High Contrast (AAA)', fg: '#1C1917', bg: '#FAF8F5' },
  { label: 'Dark Mode Crisp', fg: '#F5F5F4', bg: '#1C1917' },
];

function ContrastCritiqueLab() {
  const [fg, setFg] = useState('#A8A29E');
  const [bg, setBg] = useState('#F5F5F4');
  const [fontSize, setFontSize] = useState(14);

  const contrast = wcagContrastRatio(fg, bg);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-200">
          <Eye className="w-4 h-4 text-amber-600" />
          Live WCAG Contrast &amp; Readability Lab
        </span>
        <span
          className={`text-xs font-bold px-3 py-1 rounded-full border ${
            contrast.aaaNormal
              ? 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200'
              : contrast.aaNormal
                ? 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/70 dark:text-blue-200'
                : 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/70 dark:text-rose-200'
          }`}
        >
          {contrast.ratio}:1 · {contrast.aaaNormal ? 'WCAG AAA Pass' : contrast.aaNormal ? 'WCAG AA Pass' : 'Fails AA Body Text'}
        </span>
      </div>

      <div
        className="p-6 rounded-2xl border border-stone-300 dark:border-stone-700 space-y-2 transition-colors"
        style={{ backgroundColor: bg, color: fg }}
      >
        <div className="font-bold text-lg">Checkout Confirmation</div>
        <p style={{ fontSize: `${fontSize}px` }} className="leading-relaxed">
          Your order ships tomorrow. Review your delivery address carefully before confirming payment.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {SWATCH_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setFg(p.fg);
              setBg(p.bg);
            }}
            className="min-h-[34px] px-3 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 hover:border-amber-400 text-xs font-medium cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-stone-50 dark:bg-stone-800/60 p-4 rounded-xl border border-stone-200 dark:border-stone-700 text-xs">
        <label className="flex items-center justify-between gap-2">
          <span>Text Color</span>
          <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="w-10 h-8 rounded cursor-pointer" />
        </label>
        <label className="flex items-center justify-between gap-2">
          <span>Background</span>
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="w-10 h-8 rounded cursor-pointer" />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between">
            <span>Body Size</span>
            <strong>{fontSize}px</strong>
          </div>
          <input type="range" min={12} max={22} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-amber-600" />
        </label>
      </div>
    </div>
  );
}

function ClinicalTriageLab() {
  const [threshold, setThreshold] = useState(55);
  const m = computeScreeningMetrics(threshold);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-200">
          <Activity className="w-4 h-4 text-emerald-600" />
          Diagnostic Screening Simulator (1,000 Patients · 100 Truly Positive)
        </span>
        <span
          className={`text-xs font-bold px-3 py-1 rounded-full border ${
            m.sensitivityPct >= 90
              ? 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200'
              : 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200'
          }`}
        >
          {m.sensitivityPct >= 90 ? 'Strong Screening Recall' : `Missing ${m.fn} sick patient${m.fn === 1 ? '' : 's'}!`}
        </span>
      </div>

      <div className="bg-stone-50 dark:bg-stone-800/60 p-4 rounded-xl border border-stone-200 dark:border-stone-700 space-y-2">
        <div className="flex justify-between text-xs">
          <span>Decision Threshold (lower = flag more patients early)</span>
          <strong>{threshold}</strong>
        </div>
        <input
          type="range"
          min={15}
          max={85}
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="w-full accent-emerald-600"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
          <div className="text-[10px] uppercase font-bold text-emerald-800 dark:text-emerald-300">True Positive</div>
          <div className="text-xl font-extrabold text-emerald-900 dark:text-emerald-100">{m.tp}</div>
        </div>
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
          <div className="text-[10px] uppercase font-bold text-rose-800 dark:text-rose-300">Missed (FN)</div>
          <div className="text-xl font-extrabold text-rose-900 dark:text-rose-100">{m.fn}</div>
        </div>
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
          <div className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300">False Alarm (FP)</div>
          <div className="text-xl font-extrabold text-amber-900 dark:text-amber-100">{m.fp}</div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700">
          <div className="text-[10px] uppercase font-bold text-stone-500">True Negative</div>
          <div className="text-xl font-extrabold text-stone-900 dark:text-stone-100">{m.tn}</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center text-xs">
        <div className="p-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700">
          <span className="text-stone-500 block">Sensitivity (Recall)</span>
          <strong className="text-sm text-emerald-700 dark:text-emerald-400">{m.sensitivityPct}%</strong>
        </div>
        <div className="p-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700">
          <span className="text-stone-500 block">Specificity</span>
          <strong className="text-sm text-stone-900 dark:text-stone-100">{m.specificityPct}%</strong>
        </div>
        <div className="p-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700">
          <span className="text-stone-500 block">Precision (PPV)</span>
          <strong className="text-sm text-amber-700 dark:text-amber-400">{m.precisionPct}%</strong>
        </div>
      </div>
    </div>
  );
}

export default function InteractiveTestDrive({ roleId }: { roleId: RoleId }) {
  if (BUSINESS_ROLES.includes(roleId)) return <UnitEconomicsLab />;
  if (roleId === 'uiux') return <ContrastCritiqueLab />;
  if (HEALTH_ROLES.includes(roleId)) return <ClinicalTriageLab />;
  return null;
}
