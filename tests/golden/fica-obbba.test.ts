/**
 * Golden tests: FICA 2027 (SSA wage base, Pub 15) and the tips/overtime deduction
 * (Schedule 1-A phase-out: $100 per full $1,000 of MAGI over the threshold).
 * Reviewer sign-off: Shannon Rigali, CPA, 13 Dec 2026.
 */
import { describe, expect, it } from 'vitest';
import { federalData, ficaAnnual, ficaData, ficaForPeriod, obbbaEstimate } from '../../src';

const fica = ficaData(2027).data;
const fed = federalData(2027).data;

describe('FICA 2027', () => {
  it('Social Security maximum is $11,922.60 (SSA: 6.2% × $192,300)', () => {
    expect(ficaAnnual(fica, 250000).socialSecurity).toBe(11922.6);
  });
  it('$250,000: Medicare $3,625, Additional Medicare 0.9% × $50,000 = $450', () => {
    const r = ficaAnnual(fica, 250000);
    expect(r.medicare).toBe(3625);
    expect(r.additionalMedicare).toBe(450);
  });
  it('a paycheck that crosses the wage base pays Social Security only up to it', () => {
    const r = ficaForPeriod(fica, 10000, 190000);
    expect(r.socialSecurity).toBe(142.6); // 6.2% × 2,300
  });
  it('Additional Medicare starts only after $200,000 year to date', () => {
    expect(ficaForPeriod(fica, 10000, 195000).additionalMedicare).toBe(45); // 0.9% × 5,000
    expect(ficaForPeriod(fica, 10000, 100000).additionalMedicare).toBe(0);
  });
});

describe('No tax on tips / overtime (2027)', () => {
  const base = { year: 2027 as const, taxableIncomeBefore: 80000 };
  it('tips capped at $25,000', () => {
    const r = obbbaEstimate(fed, { ...base, status: 'single', magi: 100000, tips: 30000, overtimePremium: 0 });
    expect(r.tipsDeduction).toBe(25000);
  });
  it('overtime premium capped at $12,500 single / $25,000 MFJ', () => {
    expect(obbbaEstimate(fed, { ...base, status: 'single', magi: 100000, tips: 0, overtimePremium: 15000 }).overtimeDeduction).toBe(12500);
    expect(obbbaEstimate(fed, { ...base, status: 'mfj', magi: 100000, tips: 0, overtimePremium: 30000 }).overtimeDeduction).toBe(25000);
  });
  it('phase-out: MAGI $160,500 single → 10 full thousands × $100 = $1,000 off', () => {
    const r = obbbaEstimate(fed, { ...base, status: 'single', magi: 160500, tips: 25000, overtimePremium: 0 });
    expect(r.phaseoutReduction).toBe(1000);
    expect(r.tipsDeduction).toBe(24000);
  });
  it('phase-out fully removes the deduction at high income', () => {
    const r = obbbaEstimate(fed, { ...base, status: 'single', magi: 500000, tips: 25000, overtimePremium: 12500 });
    expect(r.totalDeduction).toBe(0);
  });
  it('savings at the 22% bracket: $10,000 of tips saves $2,200', () => {
    const r = obbbaEstimate(fed, { ...base, status: 'single', magi: 100000, tips: 10000, overtimePremium: 0 });
    expect(r.estimatedFederalSavings).toBe(2200);
  });
});
