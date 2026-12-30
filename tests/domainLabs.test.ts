import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeScreeningMetrics,
  computeUnitEconomics,
  wcagContrastRatio,
} from '../src/lib/domainLabs.ts';

test('computeUnitEconomics calculates LTV, ratio, payback, and sustainability verdict', () => {
  const healthy = computeUnitEconomics({
    arpu: 1000,
    grossMarginPct: 80,
    monthlyChurnPct: 4,
    cac: 4000,
  });
  // monthly profit = 800, LTV = 800/0.04 = 20000, ratio = 5, payback = 5 mo
  assert.equal(healthy.ltv, 20000);
  assert.equal(healthy.ltvCacRatio, 5);
  assert.equal(healthy.paybackMonths, 5);
  assert.equal(healthy.verdict, 'healthy');

  const burning = computeUnitEconomics({
    arpu: 500,
    grossMarginPct: 50,
    monthlyChurnPct: 15,
    cac: 4000,
  });
  assert.equal(burning.verdict, 'burning');
});

test('wcagContrastRatio accurately grades black/white AAA and low-contrast fail', () => {
  const bw = wcagContrastRatio('#000000', '#FFFFFF');
  assert.equal(bw.ratio, 21);
  assert.equal(bw.aaaNormal, true);
  assert.equal(bw.aaNormal, true);

  const poor = wcagContrastRatio('#A8A29E', '#F5F5F4');
  assert.equal(poor.aaNormal, false);
});

test('computeScreeningMetrics shifts sensitivity down and specificity up as threshold rises', () => {
  const low = computeScreeningMetrics(20);
  const high = computeScreeningMetrics(80);
  assert.equal(low.tp + low.fn, 100);
  assert.equal(low.fp + low.tn, 900);
  assert.ok(low.sensitivityPct > high.sensitivityPct);
  assert.ok(high.specificityPct > low.specificityPct);
});
