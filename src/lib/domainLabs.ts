/**
 * Pure domain calculations for interactive Step 2 Test Drive mini-labs.
 */

export interface UnitEconomicsResult {
  ltv: number;
  ltvCacRatio: number;
  paybackMonths: number;
  verdict: 'healthy' | 'borderline' | 'burning';
}

export function computeUnitEconomics(args: {
  arpu: number;
  grossMarginPct: number;
  monthlyChurnPct: number;
  cac: number;
}): UnitEconomicsResult {
  const margin = Math.max(0.05, Math.min(1, args.grossMarginPct / 100));
  const churn = Math.max(0.005, args.monthlyChurnPct / 100);
  const grossMonthlyProfit = Math.max(1, args.arpu * margin);
  const ltv = Math.round(grossMonthlyProfit / churn);
  const ltvCacRatio = Number((ltv / Math.max(1, args.cac)).toFixed(2));
  const paybackMonths = Number((args.cac / grossMonthlyProfit).toFixed(1));
  const verdict =
    ltvCacRatio >= 3 && paybackMonths <= 12
      ? 'healthy'
      : ltvCacRatio >= 2
        ? 'borderline'
        : 'burning';
  return { ltv, ltvCacRatio, paybackMonths, verdict };
}

function channelToLinear(byte: number): number {
  const s = byte / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 0;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

export function wcagContrastRatio(fgHex: string, bgHex: string): {
  ratio: number;
  aaNormal: boolean;
  aaaNormal: boolean;
  aaLarge: boolean;
} {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  const ratio = Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
  return {
    ratio,
    aaNormal: ratio >= 4.5,
    aaaNormal: ratio >= 7.0,
    aaLarge: ratio >= 3.0,
  };
}

export interface ScreeningMetrics {
  tp: number;
  fn: number;
  fp: number;
  tn: number;
  sensitivityPct: number;
  specificityPct: number;
  precisionPct: number;
}

/**
 * Simulates a 1,000-patient screening cohort (100 truly positive, 900 healthy)
 * as the diagnostic positivity threshold shifts from 10 to 90.
 */
export function computeScreeningMetrics(threshold: number): ScreeningMetrics {
  const t = Math.max(10, Math.min(90, threshold));
  const totalPos = 100;
  const totalNeg = 900;
  // Smooth monotonic sigmoid approximation of well-separated risk score distributions
  const sensRate = 1 / (1 + Math.exp((t - 62) / 10));
  const fprRate = 1 / (1 + Math.exp((t - 34) / 11));

  const tp = Math.round(totalPos * sensRate);
  const fn = totalPos - tp;
  const fp = Math.round(totalNeg * fprRate);
  const tn = totalNeg - fp;

  const sensitivityPct = Math.round((tp / totalPos) * 100);
  const specificityPct = Math.round((tn / totalNeg) * 100);
  const precisionPct = tp + fp > 0 ? Math.round((tp / (tp + fp)) * 100) : 0;

  return { tp, fn, fp, tn, sensitivityPct, specificityPct, precisionPct };
}
