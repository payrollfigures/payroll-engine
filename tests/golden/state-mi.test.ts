/**
 * Golden tests: Michigan withholding (Treasury Form 446, Rev. 02-26) and city income taxes.
 * Form 446 publishes no worked example; cases are hand-worked from its rate (4.25%) and personal
 * exemption ($5,900): tax = 4.25% × (wages − exemptions × 5,900 ÷ periods).
 * The 2027 Form 446 was not published on 13 Dec 2026, so the 2027 file carries the 2026 rate and
 * exemption forward (status "pending"); the 2027 cases therefore match the 2026 ones.
 * City cases use the per-period exemption amounts Treasury prints in Form 5469 (2026 City of Detroit
 * Income Tax Withholding Guide): $11.54 weekly, $23.08 biweekly, $25.00 semi-monthly, $50.00 monthly,
 * $1.64 daily for a $600 exemption.
 */
import { describe, expect, it } from 'vitest';
import { MI_DATA, michigan, miCity, miCityExemption } from '../../src/state/mi';
import type { TaxYear } from '../../src/types';

type Inputs = Record<string, number | string>;
function withhold(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Inputs) {
  return michigan.withholding({ year, periods, wagesPerPeriod, inputs, federalStatus: 'single' }).amount;
}
function locals(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Inputs) {
  return michigan.localTaxes!({ year, periods, wagesPerPeriod, inputs, federalStatus: 'single', grossPerPeriod: wagesPerPeriod, ficaWagesPerPeriod: wagesPerPeriod });
}
const amounts = (year: TaxYear, wages: number, periods: number, inputs: Inputs) =>
  Object.fromEntries(locals(year, wages, periods, inputs).map((l) => [l.key, l.amount]));

for (const year of [2026, 2027] as const) {
  describe(`Michigan ${year} – Form 446 flat-rate formula`, () => {
    it('biweekly $2,000, 1 exemption → 4.25% × (2,000 − 5,900/26 = 1,773.08) = $75.36', () => {
      expect(withhold(year, 2000, 26, { exemptions: 1 })).toBe(75.36);
    });
    it('weekly $1,000, 0 exemptions, $10 extra → 42.50 + 10 = $52.50', () => {
      expect(withhold(year, 1000, 52, { exemptions: 0, extra: 10 })).toBe(52.5);
    });
    it('monthly $6,000, 3 exemptions → 4.25% × (6,000 − 17,700/12 = 4,525) = 192.3125 → $192.31', () => {
      expect(withhold(year, 6000, 12, { exemptions: 3 })).toBe(192.31);
    });
    it('weekly $100, 1 exemption (113.46 a week) → $0', () => {
      expect(withhold(year, 100, 52, { exemptions: 1 })).toBe(0);
    });
    it('daily $200, 1 exemption, 260 periods → 4.25% × (200 − 22.69) = $7.54', () => {
      expect(withhold(year, 200, 260, { exemptions: 1 })).toBe(7.54);
    });
    it('bonuses: flat 4.25% with no exemption adjustment (Form 446 “Bonuses and Other Payments”)', () => {
      expect(michigan.supplementalRate(year)).toBe(0.0425);
    });
  });

  describe(`Michigan ${year} – city income taxes`, () => {
    const d = MI_DATA[year].data;
    it('Detroit $600 exemption per period matches Form 5469: 11.54 / 23.08 / 25.00 / 50.00 / 1.64', () => {
      const det = miCity(d, 'detroit')!;
      expect([52, 26, 24, 12, 260].map((p) => miCityExemption(d, det, p, 1))).toEqual([11.54, 23.08, 25, 50, 1.64]);
    });
    it('Detroit resident, biweekly $2,000, 1 exemption → 2.4% × (2,000 − 23.08) = $47.45', () => {
      expect(amounts(year, 2000, 26, { homeCity: 'detroit', workCity: 'none', cityExemptions: 1 })).toEqual({ mi_detroit: 47.45 });
    });
    it('nonresident working in Detroit → 1.2% × 1,976.92 = $23.72', () => {
      expect(amounts(year, 2000, 26, { homeCity: 'none', workCity: 'detroit', cityExemptions: 1 })).toEqual({ mi_detroit: 23.72 });
    });
    it('Grand Rapids resident working in Detroit → Detroit 1.2% $23.72 + Grand Rapids max(1.5% − 1.2%, 0.75%) = 0.75% $14.83', () => {
      expect(amounts(year, 2000, 26, { homeCity: 'grand_rapids', workCity: 'detroit', cityExemptions: 1 })).toEqual({ mi_detroit: 23.72, mi_grand_rapids: 14.83 });
    });
    it('Detroit resident working in Grand Rapids → GR 0.75% $14.83 + Detroit 2.4% − 0.75% = 1.65% → $32.62', () => {
      // Form 5469: Detroit rate for a resident employed in another taxing city = 2.4% minus that city's nonresident rate.
      expect(amounts(year, 2000, 26, { homeCity: 'detroit', workCity: 'grand_rapids', cityExemptions: 1 })).toEqual({ mi_grand_rapids: 14.83, mi_detroit: 32.62 });
    });
    it('Saginaw resident working in Flint → Flint 0.5% $9.88 + Saginaw 1.5% − 0.5% = 1.0% on (2,000 − 28.85) = $19.71', () => {
      // Saginaw guide: subtract the other city's nonresident rate from 1.5% (not below 0.75%); $750 exemption ÷ 26 = 28.85.
      expect(amounts(year, 2000, 26, { homeCity: 'saginaw', workCity: 'flint', cityExemptions: 1 })).toEqual({ mi_flint: 9.88, mi_saginaw: 19.71 });
    });
    it('Port Huron resident working in Grand Rapids → Port Huron withheld at 0.5% (guide), $9.88', () => {
      expect(amounts(year, 2000, 26, { homeCity: 'port_huron', workCity: 'grand_rapids', cityExemptions: 1 }).mi_port_huron).toBe(9.88);
    });
    it('Grayling resident ($3,000 exemption), weekly $1,000 → 1% × (1,000 − 57.69) = $9.42', () => {
      expect(amounts(year, 1000, 52, { homeCity: 'grayling', cityExemptions: 1 })).toEqual({ mi_grayling: 9.42 });
    });
    it('Hudson withholds a straight 1% with no exemptions → $20.00 on $2,000', () => {
      expect(amounts(year, 2000, 26, { homeCity: 'hudson', cityExemptions: 2 })).toEqual({ mi_hudson: 20 });
    });
    it('living and working in the same city → resident rate only; no city → no line', () => {
      expect(amounts(year, 2000, 26, { homeCity: 'flint', workCity: 'flint', cityExemptions: 1 })).toEqual({ mi_flint: 19.77 });
      expect(locals(year, 2000, 26, { homeCity: 'none', workCity: 'none' })).toEqual([]);
    });
    it('17 covered cities; 7 taxing cities listed as not covered', () => {
      expect(d.cities).toHaveLength(17);
      expect(d.not_covered.map((c) => c.id).sort()).toEqual(['albion', 'benton_harbor', 'big_rapids', 'lansing', 'muskegon_heights', 'portland', 'springfield']);
    });
  });
}

describe('Michigan data status', () => {
  it('2026 verified, 2027 pending (Form 446 for 2027 not yet published); 2027 minimum wage $15.00', () => {
    expect(MI_DATA[2026].meta.status).toBe('verified');
    expect(MI_DATA[2027].meta.status).toBe('pending');
    expect(MI_DATA[2027].data.minimum_wage).toBe(15);
    expect(MI_DATA[2026].data.minimum_wage).toBe(13.73);
  });
});
