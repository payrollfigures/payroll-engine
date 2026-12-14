/**
 * Golden tests: Wisconsin withholding, Publication W-166 (1/26) "Alternate Method of Withholding
 * Wisconsin Income Tax". Examples 1–3 are the department's own worked examples (W-166 pp. 26–27).
 * The 2027 figures are carried forward from 2026 (status "pending"; DOR's October 2026 Withholding Tax
 * Update says no rate change is planned), so every case runs for both years.
 */
import { describe, expect, it } from 'vitest';
import { WI_DATA, wiDeduction, wiSupplementalFlatRate, wisconsin } from '../../src/state/wi';
import type { TaxYear } from '../../src/types';

function withhold(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Record<string, number | string>) {
  return wisconsin.withholding({ year, periods, wagesPerPeriod, inputs, federalStatus: 'single' }).amount;
}

for (const year of [2026, 2027] as const) {
  describe(`Wisconsin ${year} – W-166 alternate method`, () => {
    it('W-166 Example 1: single, weekly $350, 1 exemption → $7.59', () => {
      // (a) 350 × 52 = 18,200; (b) 6,702 − 12% × 420 (50.40) = 6,651.60; (c) 11,548.40;
      // (d) 1 × 400; (e) 11,148.40; (f) × 3.54% = 394.65; (g) ÷ 52 = 7.59.
      expect(wiDeduction(WI_DATA[year].data, 'single', 18200)).toBe(6651.6);
      expect(withhold(year, 350, 52, { status: 'single', exemptions: 1 })).toBe(7.59);
    });
    it('W-166 Example 2: single, weekly $500, 3 exemptions → $14.34', () => {
      // 26,000; 6,702 − 986.40 = 5,715.60; 20,284.40 − 1,200 = 19,084.40;
      // 451.70 + 6,324.40 × 4.65% (294.08) = 745.78; ÷ 52 = 14.34.
      expect(withhold(year, 500, 52, { status: 'single', exemptions: 3 })).toBe(14.34);
    });
    it('W-166 Example 3: married, biweekly $1,000, 3 exemptions → $22.08', () => {
      // 26,000; 9,461 − 20% × 273 (54.60) = 9,406.40; 16,593.60 − 1,200 = 15,393.60;
      // 451.70 + 2,633.60 × 4.65% (122.46) = 574.16; ÷ 26 = 22.08.
      expect(withhold(year, 1000, 26, { status: 'married', exemptions: 3 })).toBe(22.08);
    });
    it('single $80,000 biweekly, 1 exemption: deduction fully phased out ($73,630+) → $150.43', () => {
      // Deduction 0; 80,000 − 400 = 79,600; 1,045.04 + 54,080 × 5.30% (2,866.24) = 3,911.28; ÷ 26 = 150.43.
      expect(wiDeduction(WI_DATA[year].data, 'single', 80000)).toBe(0);
      expect(withhold(year, 80000 / 26, 26, { status: 'single', exemptions: 1 })).toBe(150.43);
    });
    it('married $60,000 monthly, 2 exemptions: partial phase-out → $224.33', () => {
      // 9,461 − 20% × 34,273 (6,854.60) = 2,606.40; 60,000 − 2,606.40 − 800 = 56,593.60;
      // 1,045.04 + 31,073.60 × 5.30% (1,646.90) = 2,691.94; ÷ 12 = 224.33.
      expect(withhold(year, 5000, 12, { status: 'married', exemptions: 2 })).toBe(224.33);
    });
    it('married at $73,032 or more gets no deduction', () => {
      expect(wiDeduction(WI_DATA[year].data, 'married', 73032)).toBe(0);
      expect(wiDeduction(WI_DATA[year].data, 'married', 73031)).toBe(0.2);
    });
    it('top bracket: $281,950 annual, single, 0 exemptions → $14,659.33', () => {
      // 14,582.83 + 1,000 × 7.65% = 14,659.33.
      expect(withhold(year, 281950, 1, { status: 'single', exemptions: 0 })).toBe(14659.33);
    });
    it('low wages: weekly $100 single → annual 5,200 is below the $6,702 deduction → $0, plus $10 extra', () => {
      expect(withhold(year, 100, 52, { status: 'single', exemptions: 1 })).toBe(0);
      expect(withhold(year, 100, 52, { status: 'single', exemptions: 1, extra: 10 })).toBe(10);
    });
    it('supplemental pay: aggregate method (no single flat rate); W-166 flat percentages by salary', () => {
      expect(wisconsin.supplementalRate(year)).toBeNull();
      expect(wiSupplementalFlatRate(WI_DATA[year].data, 10000)).toBe(0.0354);
      expect(wiSupplementalFlatRate(WI_DATA[year].data, 50000)).toBe(0.053);
      expect(wiSupplementalFlatRate(WI_DATA[year].data, 300000)).toBe(0.0765);
    });
    it('no local tax and no leave program', () => {
      expect(wisconsin.localTaxes).toBeUndefined();
      expect(wisconsin.leavePrograms(year)).toEqual([]);
    });
  });
}
