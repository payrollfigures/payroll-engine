/**
 * Golden tests: Arizona withholding = Form A-4 elected percentage × gross taxable wages (+ extra).
 * Percentages from the ADOR 2026 Form A-4 (0.5%–3.5% in 0.5-point steps, zero election, 2.0% default);
 * no 2027 A-4 is published, so 2027 carries the 2026 percentages forward and every case runs for both years.
 * ADOR publishes no worked example; each case is hand-worked below.
 */
import { describe, expect, it } from 'vitest';
import { AZ_DATA, arizona } from '../../src/state/az';
import type { TaxYear } from '../../src/types';

function withhold(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Record<string, number | string>) {
  return arizona.withholding({ year, periods, wagesPerPeriod, inputs, federalStatus: 'single' }).amount;
}

for (const year of [2026, 2027] as const) {
  describe(`Arizona ${year} – Form A-4 percentage`, () => {
    it('biweekly $2,000 at 2.0% → $40.00', () => {
      expect(withhold(year, 2000, 26, { pct: '0.02' })).toBe(40);
    });
    it('no A-4 filed → 2.0% default: weekly 40 hours at the state minimum wage', () => {
      // 2026: 15.15 × 40 = 606 × 2% = 12.12; 2027: 15.65 × 40 = 626 × 2% = 12.52
      const wages = AZ_DATA[year].data.minimum_wage * 40;
      expect(withhold(year, wages, 52, { pct: 'none' })).toBe(year === 2026 ? 12.12 : 12.52);
    });
    it('monthly $5,000 at 3.5% plus $25 extra → 175 + 25 = $200.00', () => {
      expect(withhold(year, 5000, 12, { pct: '0.035', extra: 25 })).toBe(200);
    });
    it('semi-monthly $1,234.56 at 0.5% → 6.1728 → $6.17', () => {
      expect(withhold(year, 1234.56, 24, { pct: '0.005' })).toBe(6.17);
    });
    it('biweekly $3,846.15 at 3.0% → 115.3845 → $115.38', () => {
      expect(withhold(year, 3846.15, 26, { pct: '0.03' })).toBe(115.38);
    });
    it('box 2 zero election → $0, and the extra amount does not apply', () => {
      expect(withhold(year, 4000, 26, { pct: 'zero', extra: 50 })).toBe(0);
    });
    it('a percentage not on the A-4 (old 2.7% default) falls back to the 2.0% default → $1,000 × 2% = $20.00', () => {
      expect(withhold(year, 1000, 52, { pct: '0.027' })).toBe(20);
    });
    it('no flat supplemental rate; W-2 box 1 wages, so 401(k), HSA and Section 125 are excluded; no leave or local tax', () => {
      expect(arizona.supplementalRate(year)).toBeNull();
      expect(arizona.wageRules(year)).toEqual({ excludes401k: true, excludesHsa: true, excludesSection125: true });
      expect(arizona.leavePrograms(year)).toEqual([]);
      expect(arizona.localTaxes).toBeUndefined();
    });
    it('the select offers no-form, the seven A-4 percentages and the zero election', () => {
      const sel = arizona.inputs(year)[0]!;
      expect(sel.options!.map((o) => o.value)).toEqual(['none', '0.005', '0.01', '0.015', '0.02', '0.025', '0.03', '0.035', 'zero']);
    });
  });
}

describe('Arizona data', () => {
  it('2.5% income tax, 2.0% default, 2027 minimum wage $15.65; both files pending', () => {
    expect(AZ_DATA[2027].data.income_tax_rate).toBe(0.025);
    expect(AZ_DATA[2027].data.default_percentage).toBe(0.02);
    expect(AZ_DATA[2027].data.minimum_wage).toBe(15.65);
    expect(AZ_DATA[2026].data.minimum_wage).toBe(15.15);
    expect(AZ_DATA[2027].meta.status).toBe('pending');
  });
});
