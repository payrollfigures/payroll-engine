/**
 * Golden tests: Georgia withholding, percentage method of the Georgia DOR 2026 Employer's Withholding
 * Tax Guide (revised September 2026), Tables E and F, p. 51–52. Rate 4.99%.
 * The 2027 guide is not published, so the 2027 file carries the 2026 figures forward (status "pending")
 * and every case is run for both years.
 */
import { describe, expect, it } from 'vitest';
import { GA_DATA, georgia } from '../../src/state/ga';
import type { TaxYear } from '../../src/types';

function withhold(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Record<string, number | string | boolean>) {
  return georgia.withholding({ year, periods, wagesPerPeriod, inputs, federalStatus: 'single' }).amount;
}

for (const year of [2026, 2027] as const) {
  describe(`Georgia ${year} – percentage method`, () => {
    it('DOR Example #1 (Table E, p. 51): married, spouse not working, semi-monthly $2,000, 1 child → $27.03', () => {
      // Guide: "$2,000.00 … Less Standard Deduction $1250.00 … Less Dependent Allowance $208.33 X 1 …
      // Wages subject to withholding 541.67 … Multiply 541.67 x 0.0499 = 27.03"
      expect(withhold(year, 2000, 24, { status: 'mfj_one', dependents: 1 })).toBe(27.03);
    });
    it('DOR Example #2 (Table F, p. 52): head of household, biweekly $935, 2 children → $0', () => {
      // Guide: "$935.00 … Less Standard Deduction $576.92 … Less Dependent Allowance $192.31 X 2 = $384.62 …
      // Wages subject to withholding $0.00"
      expect(withhold(year, 935, 26, { status: 'hoh', dependents: 2 })).toBe(0);
    });
    it('single, biweekly $2,500, 0 allowances → (2,500 − 576.92) × 4.99% = $95.96', () => {
      // 1,923.08 × 0.0499 = 95.9617
      expect(withhold(year, 2500, 26, { status: 'single' })).toBe(95.96);
    });
    it('married filing jointly, both working (letter B), monthly $6,000, 2 dependents → $195.44', () => {
      // 6,000 − 1,250.00 (col. 3) − 2 × 416.67 = 3,916.66; × 0.0499 = 195.441
      expect(withhold(year, 6000, 12, { status: 'mfj_both', dependents: 2 })).toBe(195.44);
    });
    it('single, weekly $1,000, 1 Line 5 adjustments allowance + $10 Line 6 → $40.71', () => {
      // 1,000 − 288.46 − 96.15 = 615.39; × 0.0499 = 30.708 → 30.71; + 10
      expect(withhold(year, 1000, 52, { status: 'single', adjustments: 1, extra: 10 })).toBe(40.71);
    });
    it('daily (misc.) $200, single → (200 − 41.10) × 4.99% = $7.93', () => {
      // 158.90 × 0.0499 = 7.929
      expect(withhold(year, 200, 260, { status: 'single' })).toBe(7.93);
    });
    it('annual $80,000, married one spouse working, 3 dependents → $1,746.50', () => {
      // 80,000 − 30,000 − 3 × 5,000 = 35,000; × 0.0499 = 1,746.50
      expect(withhold(year, 80000, 1, { status: 'mfj_one', dependents: 3 })).toBe(1746.5);
    });
    it('married filing separately uses column (3), same as letter B', () => {
      expect(withhold(year, 6000, 12, { status: 'mfs', dependents: 2 })).toBe(195.44);
    });
    it('G-4 Line 8 exempt → $0, even with extra', () => {
      expect(withhold(year, 3000, 26, { status: 'single', exempt: true, extra: 25 })).toBe(0);
    });
    it('bonuses: flat supplemental rate equals the 4.99% income tax rate; all pre-tax deductions excluded', () => {
      expect(georgia.supplementalRate(year)).toBe(0.0499);
      expect(georgia.wageRules(year)).toEqual({ excludes401k: true, excludesHsa: true, excludesSection125: true });
      expect(georgia.leavePrograms(year)).toEqual([]);
      expect(georgia.localTaxes).toBeUndefined();
    });
  });
}

describe('Georgia data status', () => {
  it('2026 verified against the September 2026 guide; 2027 pending (2026 carried forward)', () => {
    expect(GA_DATA[2026].meta.status).toBe('verified');
    expect(GA_DATA[2027].meta.status).toBe('pending');
    expect(GA_DATA[2027].data).toEqual(GA_DATA[2026].data);
  });
});
