/**
 * Golden tests: Indiana state and county withholding, DOR Departmental Notice #1
 * (R46 / 01-26 for 2026, R47 / 10-26 for the rates in force on 1 Jan 2027).
 * The first case in each year is DN#1's own worked example (page 3): weekly $800, five personal
 * exemptions, three additional dependents, one first-time additional dependent, two adopted dependents,
 * county rate 0.01 → deduction constant $326.92, taxable $473.08, state $13.96 (2.95%), county $4.73.
 * Other cases are hand-worked from the deduction-constant tables (annual amount ÷ periods, to cents).
 */
import { describe, expect, it } from 'vitest';
import { IN_DATA, inDeductionConstants, indiana } from '../../src/state/in';
import type { TaxYear } from '../../src/types';

type Inputs = Record<string, number | string>;
function withhold(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Inputs) {
  return indiana.withholding({ year, periods, wagesPerPeriod, inputs, federalStatus: 'single' }).amount;
}
function county(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Inputs) {
  return indiana.localTaxes!({ year, periods, wagesPerPeriod, inputs, federalStatus: 'single', grossPerPeriod: wagesPerPeriod, ficaWagesPerPeriod: wagesPerPeriod });
}
const dnExample = { personal: 5, dependents: 3, firstTime: 1, adopted: 2, homeCounty: 'harrison' }; // Harrison County rate is 0.01

describe('Indiana 2026 – Departmental Notice #1', () => {
  it('DN#1 worked example: weekly $800 → constant 326.92, taxable 473.08, state $13.96, county (1%) $4.73', () => {
    const k = inDeductionConstants(IN_DATA[2026].data, 52, { personal: 5, dependents: 3, firstTime: 1, adopted: 2 });
    expect([k.a, k.b, k.b7, k.c, k.total]).toEqual([96.15, 86.54, 28.85, 115.38, 326.92]);
    expect(withhold(2026, 800, 52, dnExample)).toBe(13.96);
    expect(county(2026, 800, 52, dnExample).map((l) => l.amount)).toEqual([4.73]);
  });
  it('deduction constants match the printed tables (A daily 1 = 2.74, B semi-monthly 3 = 187.50, C monthly 4 = 1,000.00, A bi-weekly 4 = 153.85)', () => {
    const d = IN_DATA[2026].data;
    expect(inDeductionConstants(d, 260, { personal: 1, dependents: 0, firstTime: 0, adopted: 0 }).a).toBe(2.74);
    expect(inDeductionConstants(d, 24, { personal: 0, dependents: 3, firstTime: 0, adopted: 0 }).b).toBe(187.5);
    expect(inDeductionConstants(d, 12, { personal: 0, dependents: 0, firstTime: 0, adopted: 4 }).c).toBe(1000);
    expect(inDeductionConstants(d, 26, { personal: 4, dependents: 0, firstTime: 0, adopted: 0 }).a).toBe(153.85);
  });
  it('biweekly $2,000, 1 exemption, Marion County → 2.95% × 1,961.54 = $57.87 state; 2.02% = $39.62 county', () => {
    const inputs = { personal: 1, homeCounty: 'marion' };
    expect(withhold(2026, 2000, 26, inputs)).toBe(57.87);
    expect(county(2026, 2000, 26, inputs)[0]!.amount).toBe(39.62);
  });
  it('lived outside Indiana on 1 Jan, works in Lake County: semi-monthly $3,000, 2 exemptions → state $86.04, Lake 1.5% $43.75', () => {
    // 2,000 ÷ 24 = 83.33; 3,000 − 83.33 = 2,916.67; × 2.95% = 86.04; × 1.5% = 43.75
    const inputs = { personal: 2, homeCounty: 'none', workCounty: 'lake' };
    expect(withhold(2026, 3000, 24, inputs)).toBe(86.04);
    const lines = county(2026, 3000, 24, inputs);
    expect(lines.map((l) => [l.label, l.amount])).toEqual([['Lake County income tax', 43.75]]);
  });
  it('the work county is ignored for an Indiana resident; no county at all → no county line', () => {
    expect(county(2026, 2000, 26, { personal: 1, homeCounty: 'marion', workCounty: 'lake' })[0]!.label).toBe('Marion County income tax');
    expect(county(2026, 2000, 26, { personal: 1, homeCounty: 'none', workCounty: 'none' })).toEqual([]);
  });
  it('daily $200, 1 exemption → constant 2.74 (÷ 365), 197.26 × 2.95% = $5.82', () => {
    expect(withhold(2026, 200, 260, { personal: 1 })).toBe(5.82);
  });
  it('wages below the deduction constant → $0; WH-4 lines 9 and 10 extras are added', () => {
    expect(withhold(2026, 15, 52, { personal: 1 })).toBe(0);
    expect(withhold(2026, 2000, 26, { personal: 1, extra: 5 })).toBe(62.87);
    expect(county(2026, 2000, 26, { personal: 1, homeCounty: 'marion', extraCounty: 3 })[0]!.amount).toBe(42.62);
  });
  it('Boone County: 1.70% on 1 Jan 2026 → $33.35 on 1,961.54', () => {
    expect(county(2026, 2000, 26, { personal: 1, homeCounty: 'boone' })[0]!.amount).toBe(33.35);
  });
  it('bonuses are withheld without exemptions, i.e. at the flat 2.95% state rate', () => {
    expect(indiana.supplementalRate(2026)).toBe(0.0295);
  });
});

describe('Indiana 2027 – 2.90% state rate, county rates effective 1 Oct 2026', () => {
  it('DN#1 worked example at 2.90%: taxable 473.08 → state $13.72, county (1%) $4.73', () => {
    expect(withhold(2027, 800, 52, dnExample)).toBe(13.72);
    expect(county(2027, 800, 52, dnExample)[0]!.amount).toBe(4.73);
  });
  it('biweekly $2,000, 1 exemption, Marion County → 2.9% × 1,961.54 = $56.88 state; $39.62 county', () => {
    const inputs = { personal: 1, homeCounty: 'marion' };
    expect(withhold(2027, 2000, 26, inputs)).toBe(56.88);
    expect(county(2027, 2000, 26, inputs)[0]!.amount).toBe(39.62);
  });
  it('nonresident working in Lake County: semi-monthly $3,000, 2 exemptions → state $84.58, county $43.75', () => {
    const inputs = { personal: 2, homeCounty: 'none', workCounty: 'lake' };
    expect(withhold(2027, 3000, 24, inputs)).toBe(84.58);
    expect(county(2027, 3000, 24, inputs)[0]!.amount).toBe(43.75);
  });
  it('Boone County rises to 1.71% from 1 Oct 2026 → $33.54 on 1,961.54', () => {
    expect(county(2027, 2000, 26, { personal: 1, homeCounty: 'boone' })[0]!.amount).toBe(33.54);
  });
  it('daily $200 → 197.26 × 2.9% = $5.72; below the constant → $0; bonus rate 2.9%', () => {
    expect(withhold(2027, 200, 260, { personal: 1 })).toBe(5.72);
    expect(withhold(2027, 15, 52, { personal: 1 })).toBe(0);
    expect(indiana.supplementalRate(2027)).toBe(0.029);
  });
});

describe('Indiana county table', () => {
  it('all 92 counties, DOR codes 01–92, every rate > 0, both years', () => {
    for (const year of [2026, 2027] as const) {
      const c = IN_DATA[year].data.counties;
      expect(c).toHaveLength(92);
      expect(c.map((x) => x.code)).toEqual(Array.from({ length: 92 }, (_, i) => String(i + 1).padStart(2, '0')));
      expect(c.every((x) => x.rate > 0 && x.rate < 0.04)).toBe(true);
      expect(new Set(c.map((x) => x.id)).size).toBe(92);
    }
  });
});
