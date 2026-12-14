/**
 * W-4 step by step. Hand-checked with the Pub 15-T (2027) Worksheet 1A annual tables:
 * $2,500 biweekly (annual $65,000), Single.
 */
import { describe, expect, it } from 'vitest';
import { extraPerPaycheck, w4StepImpact, type W4StepsInput } from '../../src/tools/w4';

const base: W4StepsInput = { year: 2027, frequency: 'biweekly', wagesPerPeriod: 2500, filingStatus: 'single', step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0, exempt: false };
const row = (r: ReturnType<typeof w4StepImpact>, key: string) => r.rows.find((x) => x.key === key)!;

describe('w4StepImpact', () => {
  it('Step 1 only: ($65,000 − $8,600) on the Single table = $5,552 a year, $213.54 a paycheck', () => {
    const r = w4StepImpact(base);
    expect(r.baseline).toBe(213.54);
    expect(r.final).toBe(213.54);
    expect(r.adjustedAnnualWage).toBe(56400);
    expect(r.rows).toHaveLength(7);
  });

  it('Step 2 box: no $8,600 subtraction, Step 2 table → $9,787.38 a year, $376.44 a paycheck', () => {
    const r = w4StepImpact({ ...base, step2: true });
    expect(row(r, 'step2').after).toBe(376.44);
    expect(row(r, 'step2').change).toBe(162.9);
  });

  it('Step 3 $2,000 and Step 4(c) $50: $136.62, then $186.62', () => {
    const r = w4StepImpact({ ...base, step3: 2000, step4c: 50 });
    expect(row(r, 'step3').after).toBe(136.62);
    expect(row(r, 'step3').change).toBe(-76.92);
    expect(row(r, 'step4c').after).toBe(186.62);
    expect(r.final).toBe(186.62);
    expect(r.finalAnnual).toBe(4852.12);
  });

  it('Step 4(b) $10,000 of deductions: adjusted wage $46,400 → $4,352 a year, $167.38 a paycheck', () => {
    const r = w4StepImpact({ ...base, step4b: 10000 });
    expect(row(r, 'step4b').after).toBe(167.38);
    expect(row(r, 'step4b').used).toBe(true);
    expect(row(r, 'step4a').used).toBe(false);
  });

  it('Step 4(a) $10,000 of other income raises the adjusted wage to $66,400', () => {
    const r = w4StepImpact({ ...base, step4a: 10000 });
    // 5,987 + 22% × (66,400 − 60,025) = 7,389.50 a year ÷ 26 = 284.21
    expect(row(r, 'step4a').after).toBe(284.21);
  });

  it('exempt: withholding drops to zero whatever else is entered', () => {
    const r = w4StepImpact({ ...base, step4c: 50, exempt: true });
    expect(row(r, 'exempt').before).toBe(263.54);
    expect(r.final).toBe(0);
    expect(row(r, 'exempt').changeAnnual).toBe(-6852.04);
  });

  it('extraPerPaycheck spreads a shortfall and rounds up to whole dollars', () => {
    expect(extraPerPaycheck(1000, 12)).toBe(84);
    expect(extraPerPaycheck(1000, 0)).toBe(0);
  });
});
