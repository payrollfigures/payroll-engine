/**
 * No tax on overtime / tips page helpers. Every expected number below is worked by hand from the
 * 2027 data files: standard deduction (single $16,600, MFJ $33,200), Rev. Proc. brackets,
 * Pub 15-T 2027 annual table (single, standard), caps $12,500 / $25,000 / tips $25,000,
 * phase-out $100 per full $1,000 over $150,000 ($300,000 MFJ), FICA 6.2% + 1.45%.
 */
import { describe, expect, it } from 'vitest';
import { federalData, ficaData } from '../../src';
import {
  estimateDeduction,
  flsaOvertimePay,
  flsaOvertimePremium,
  payrollTaxesOn,
  phaseoutEndsAt,
  tipsFromShifts,
  withholdingEffect,
} from '../../src/tools/obbba-tools';

const fed = federalData(2027).data;
const fica = ficaData(2027).data;

describe('overtime premium', () => {
  it('$25/h, 6 OT hours a week, 50 weeks: premium = 25 × 0.5 × 6 × 50 = $3,750', () => {
    expect(flsaOvertimePremium({ rate: 25, hours: 6, count: 50, multiplier: 1.5 })).toBe(3750);
  });
  it('full overtime pay for the same hours is 25 × 1.5 × 300 = $11,250', () => {
    expect(flsaOvertimePay({ rate: 25, hours: 6, count: 50, multiplier: 1.5 })).toBe(11250);
  });
  it('negative inputs count as zero', () => {
    expect(flsaOvertimePremium({ rate: -25, hours: 6, count: 50, multiplier: 1.5 })).toBe(0);
  });
});

describe('estimateDeduction 2027', () => {
  it('single, MAGI $70,000, $3,750 premium: full deduction, saves $587.50', () => {
    // Taxable 70,000 − 16,600 = 53,400 (22% from 52,025). After: 49,650.
    // 1,375 × 22% + 2,375 × 12% = 302.50 + 285 = 587.50
    const r = estimateDeduction(fed, { year: 2027, status: 'single', magi: 70000, overtimePremium: 3750 });
    expect(r.eligible).toBe(true);
    expect(r.taxableBefore).toBe(53400);
    expect(r.result.overtimeDeduction).toBe(3750);
    expect(r.result.estimatedFederalSavings).toBe(587.5);
    expect(r.marginalRate).toBe(0.22);
  });
  it('MFJ, MAGI $340,000, $14,000 premium: reduced by $4,000 to $10,000, saves $2,400 at 24%', () => {
    const r = estimateDeduction(fed, { year: 2027, status: 'mfj', magi: 340000, overtimePremium: 14000 });
    expect(r.result.phaseoutReduction).toBe(4000);
    expect(r.result.overtimeDeduction).toBe(10000);
    expect(r.result.estimatedFederalSavings).toBe(2400);
  });
  it('single, $15,000 premium is capped at $12,500; MAGI $128,200 saves $2,799.50', () => {
    // Taxable 111,600 → 99,100: 2,475 × 24% + 10,025 × 22% = 594 + 2,205.50
    const r = estimateDeduction(fed, { year: 2027, status: 'single', magi: 128200, overtimePremium: 15000 });
    expect(r.overtimeWithinCap).toBe(12500);
    expect(r.result.overtimeDeduction).toBe(12500);
    expect(r.result.estimatedFederalSavings).toBe(2799.5);
  });
  it('married filing separately cannot claim', () => {
    const r = estimateDeduction(fed, { year: 2027, status: 'mfs', magi: 60000, tips: 10000 });
    expect(r.eligible).toBe(false);
    expect(r.result.totalDeduction).toBe(0);
    expect(r.result.estimatedFederalSavings).toBe(0);
  });
  it('server, single, $18,000 tips, MAGI $42,000: saves $2,052', () => {
    // Taxable 25,400 → 7,400: 12,600 × 12% + 5,400 × 10% = 1,512 + 540
    const r = estimateDeduction(fed, { year: 2027, status: 'single', magi: 42000, tips: 18000 });
    expect(r.result.tipsDeduction).toBe(18000);
    expect(r.result.estimatedFederalSavings).toBe(2052);
  });
  it('tips over $25,000 are capped', () => {
    const r = estimateDeduction(fed, { year: 2027, status: 'hoh', magi: 60000, tips: 32000 });
    expect(r.result.tipsDeduction).toBe(25000);
  });
  it('phase-out counts only full $1,000 steps', () => {
    expect(estimateDeduction(fed, { year: 2027, status: 'single', magi: 150999, tips: 5000 }).result.tipsDeduction).toBe(5000);
    expect(estimateDeduction(fed, { year: 2027, status: 'single', magi: 151000, tips: 5000 }).result.tipsDeduction).toBe(4900);
  });
  it('a capped single overtime deduction is gone at $275,000', () => {
    expect(phaseoutEndsAt(fed, 'single', 12500)).toBe(275000);
    expect(phaseoutEndsAt(fed, 'mfj', 25000)).toBe(550000);
    expect(estimateDeduction(fed, { year: 2027, status: 'single', magi: 274999, overtimePremium: 20000 }).result.overtimeDeduction).toBe(100);
    expect(estimateDeduction(fed, { year: 2027, status: 'single', magi: 275000, overtimePremium: 20000 }).result.overtimeDeduction).toBe(0);
  });
});

describe('withholdingEffect (Pub 15-T 2027 Worksheet 1A)', () => {
  it('single, $52,000 biweekly, Step 4(b) $2,600: $153.54 → $141.54 a paycheck', () => {
    // 2,000 × 26 = 52,000 − 8,600 = 43,400 → 1,280 + 12% × 22,600 = 3,992 ÷ 26 = 153.54
    // 40,800 → 1,280 + 12% × 20,000 = 3,680 ÷ 26 = 141.54
    const r = withholdingEffect(fed, fica, { status: 'single', annualPay: 52000, periods: 26, step4b: 2600 });
    expect(r.before).toBe(153.54);
    expect(r.after).toBe(141.54);
    expect(r.perPaycheck).toBe(12);
    expect(r.annual).toBe(312);
    expect(r.socialSecurity).toBe(124);
    expect(r.medicare).toBe(29);
  });
  it('no Step 4(b) amount means no change', () => {
    const r = withholdingEffect(fed, fica, { status: 'single', annualPay: 52000, periods: 26, step4b: 0 });
    expect(r.perPaycheck).toBe(0);
  });
});

describe('small helpers', () => {
  it('tips from shifts: $120 × 150 shifts = $18,000', () => {
    expect(tipsFromShifts(120, 150)).toBe(18000);
  });
  it('Social Security and Medicare on $18,000 of tips: 7.65% = $1,377', () => {
    expect(payrollTaxesOn(fica, 18000)).toBe(1377);
  });
});
