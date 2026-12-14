import { describe, expect, it } from 'vitest';
import { calculateRaise, perPaycheck, takeHomeChange } from '../../src/tools/pay-raise';
import { annualIncomeTax } from '../../src/federal/annual';
import { federalData } from '../../src/data';

const r2 = (n: number) => Math.round(n * 100) / 100;

describe('calculateRaise', () => {
  it('3% on a $50,000 salary', () => {
    const r = calculateRaise({ currentPay: 50000, basis: 'annual', mode: 'percent', value: 3 });
    expect(r2(r.next.annual)).toBe(51500);
    expect(r2(r.raise.annual)).toBe(1500);
    expect(r2(r.raisePct)).toBe(0.03);
    expect(r2(r.current.hourly)).toBe(24.04); // 50,000 ÷ 2,080
    expect(r2(r.next.hourly)).toBe(24.76); // 51,500 ÷ 2,080
  });

  it('$1.50 an hour on $18: 8.33%, $3,120 a year', () => {
    const r = calculateRaise({ currentPay: 18, basis: 'hourly', mode: 'amount', value: 1.5 });
    expect(r.next.hourly).toBe(19.5);
    expect(r.current.annual).toBe(37440);
    expect(r.next.annual).toBe(40560);
    expect(r.raise.annual).toBe(3120);
    expect(r2(r.raisePct * 100)).toBe(8.33);
  });

  it('new pay → percentage: $60,000 to $66,000 is 10%', () => {
    const r = calculateRaise({ currentPay: 60000, basis: 'annual', mode: 'newPay', value: 66000 });
    expect(r2(r.raisePct)).toBe(0.1);
    expect(r.raise.annual).toBe(6000);
  });

  it('part-time hours change the yearly figure', () => {
    const r = calculateRaise({ currentPay: 20, basis: 'hourly', mode: 'percent', value: 5, hoursPerWeek: 25, weeksPerYear: 52 });
    expect(r.hoursPerYear).toBe(1300);
    expect(r2(r.next.annual)).toBe(27300); // 21 × 1,300
  });

  it('zero current pay does not divide by zero', () => {
    const r = calculateRaise({ currentPay: 0, basis: 'annual', mode: 'newPay', value: 40000 });
    expect(r.raisePct).toBe(0);
    expect(r.next.annual).toBe(40000);
  });

  it('a pay cut is allowed but never goes below zero', () => {
    expect(calculateRaise({ currentPay: 50000, basis: 'annual', mode: 'percent', value: -10 }).next.annual).toBe(45000);
    expect(calculateRaise({ currentPay: 15, basis: 'hourly', mode: 'amount', value: -20 }).next.hourly).toBe(0);
  });
});

describe('perPaycheck', () => {
  it('splits a year by pay periods', () => {
    expect(perPaycheck(52000, 'weekly')).toBe(1000);
    expect(perPaycheck(52000, 'biweekly')).toBe(2000);
    expect(r2(perPaycheck(52000, 'semimonthly'))).toBe(2166.67);
  });
});

describe('takeHomeChange (2027, single)', () => {
  it('$60,000 → $61,800, biweekly, federal only', () => {
    // Before: FIT 4,951.96 + FICA 4,590 → net 50,458.04.
    // After: adjusted 53,200 → 1,280 + 12% × 32,400 = 5,168 → 198.77 × 26 = 5,168.02; FICA 4,727.70 → net 51,904.28.
    const c = takeHomeChange(60000, 61800, { frequency: 'biweekly' });
    expect(c.before.netAnnual).toBe(50458.04);
    expect(c.after.netAnnual).toBe(51904.28);
    expect(c.netAnnual).toBe(1446.24);
    expect(r2(c.keptShare)).toBe(0.8);
    expect(c.stateModelled).toBe(false);
  });

  it('a raise never lowers take-home, even across a bracket line', () => {
    for (let s = 60000; s <= 80000; s += 500) {
      const c = takeHomeChange(s, s + 500, { frequency: 'biweekly' });
      expect(c.netAnnual).toBeGreaterThan(0);
    }
  });

  it('a modelled state adds state tax; an unmodelled one is ignored', () => {
    const ca = takeHomeChange(60000, 63000, { frequency: 'biweekly', stateCode: 'CA' });
    const fedOnly = takeHomeChange(60000, 63000, { frequency: 'biweekly' });
    expect(ca.stateModelled).toBe(true);
    expect(ca.before.netAnnual).toBeLessThan(fedOnly.before.netAnnual);
    expect(ca.netAnnual).toBeLessThan(fedOnly.netAnnual);
    // New York is not modelled yet (Texas was used here until it got its own module).
    const ny = takeHomeChange(60000, 63000, { frequency: 'biweekly', stateCode: 'NY' });
    expect(ny.stateModelled).toBe(false);
    expect(ny.netAnnual).toBe(fedOnly.netAnnual);
  });
});

describe('page figures (2027, single)', () => {
  it('bracket example: $66,000 → $71,000 crosses the 22% line at $68,625', () => {
    const fed = federalData(2027).data;
    const std = fed.standard_deduction.single;
    expect(fed.brackets.single[2]!.over + std).toBe(68625);
    // Tax owed: 49,400 taxable → 1,280 + 12% × 36,600 = 5,672. 54,400 → 1,280 + 4,707 + 22% × 2,375 = 6,509.50.
    expect(annualIncomeTax(fed, 'single', 66000 - std)).toBe(5672);
    expect(annualIncomeTax(fed, 'single', 71000 - std)).toBe(6509.5);
    // 2,625 at 12% + 2,375 at 22% = 837.50 more tax, not 22% of the whole salary.
    expect(r2(2625 * 0.12 + 2375 * 0.22)).toBe(837.5);
    const c = takeHomeChange(66000, 71000, { frequency: 'biweekly' });
    expect(c.before.netAnnual).toBe(55279.1);
    expect(c.after.netAnnual).toBe(59058.88);
    expect(c.netAnnual).toBe(3779.78);
  });

  it('$18 → $19.50 an hour, paid weekly (worked example)', () => {
    // 37,440: adjusted 28,840 → 1,280 + 12% × 8,040 = 2,244.80 → 43.17 a week. FICA 55.08.
    const c = takeHomeChange(37440, 40560, { frequency: 'weekly' });
    expect(c.before.netPerPeriod).toBe(621.75);
    expect(c.after.netPerPeriod).toBe(669.96);
    expect(c.netPerPeriod).toBe(48.21);
  });

  it('a pay cut lowers take-home, and every state module includes 2027', () => {
    const cut = takeHomeChange(60000, 54000, { frequency: 'monthly', filingStatus: 'mfj' });
    expect(cut.netAnnual).toBeLessThan(0);
    for (const code of ['AZ', 'CA', 'CO', 'GA', 'IL', 'IN', 'MA', 'MD', 'MI', 'MN', 'OR', 'VA', 'WA', 'WI']) {
      const c = takeHomeChange(60000, 61800, { frequency: 'biweekly', stateCode: code });
      expect(c.stateModelled).toBe(true);
      expect(c.netAnnual).toBeGreaterThan(0);
      expect(c.netAnnual).toBeLessThan(1800);
    }
  });

  it('zero pay and a $1M jump stay finite', () => {
    const z = takeHomeChange(0, 0, { frequency: 'biweekly' });
    expect(z.netAnnual).toBe(0);
    expect(z.keptShare).toBe(0);
    const big = takeHomeChange(1_000_000, 2_000_000, { frequency: 'biweekly' });
    expect(Number.isFinite(big.netAnnual)).toBe(true);
    expect(big.keptShare).toBeGreaterThan(0.5);
    expect(big.keptShare).toBeLessThan(0.65);
  });
});
