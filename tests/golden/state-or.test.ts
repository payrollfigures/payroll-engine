/**
 * Golden tests: Oregon withholding (Oregon Withholding Tax Formulas 150-206-436, Rev. 12-31-25),
 * statewide transit tax, Paid Leave Oregon, Metro SHS and Multnomah County PFA withholding.
 * The 2027 formulas were not published on 13 Dec 2026, so the 2027 income tax figures are the 2026 ones
 * (status "pending"); the 2027 cases below therefore match the 2026 ones except where the federal
 * estimate or a local threshold differs.
 */
import { describe, expect, it } from 'vitest';
import { leaveAnnual, leaveForPeriod } from '../../src/leave';
import { OR_DATA, oregon, orFederalSubtractionLimit, orWithholdingAnnual } from '../../src/state/or';
import type { TaxYear } from '../../src/types';

type Inputs = Record<string, number | string | boolean>;
function withhold(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Inputs, federalStatus: 'single' | 'mfj' | 'hoh' = 'single') {
  return oregon.withholding({ year, periods, wagesPerPeriod, inputs, federalStatus }).amount;
}
function locals(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Inputs) {
  return oregon.localTaxes!({ year, periods, wagesPerPeriod, inputs, federalStatus: 'single', grossPerPeriod: wagesPerPeriod, ficaWagesPerPeriod: wagesPerPeriod });
}
const entered = (annualFed: number, periods: number) => ({ fedMode: 'entered', fedWithheld: annualFed / periods });

for (const year of [2026, 2027] as const) {
  describe(`Oregon ${year} – income tax withholding formula`, () => {
    it('publication Example 1 & 2: single, 0 allowances, $25,000, federal withheld $1,000 → $1,788.88 a year', () => {
      // 150-206-436 p.5 Example 1: BASE = 25,000 − 1,000 − 2,910 = 21,090;
      // WH = 941 + (21,090 − 11,400) × 0.0875 − 263 × 0 = 941 + 847.875 = 1,788.875 (printed rounded: $1,789).
      const d = OR_DATA[year].data;
      expect(orWithholdingAnnual(d, 'single', 25000, 1000, 0).annual).toBe(1788.88);
      // Example 2 divides the annual amount: monthly $149, twice a month $75, biweekly $69, weekly $34
      // (the department rounds to whole dollars; rounding is optional, we keep cents).
      expect(withhold(year, 25000 / 12, 12, { status: 'single', allowances: 0, ...entered(1000, 12) })).toBe(149.07);
      expect(withhold(year, 25000 / 24, 24, { status: 'single', allowances: 0, ...entered(1000, 24) })).toBe(74.54);
      expect(withhold(year, 25000 / 26, 26, { status: 'single', allowances: 0, ...entered(1000, 26) })).toBe(68.8);
      expect(withhold(year, 25000 / 52, 52, { status: 'single', allowances: 0, ...entered(1000, 52) })).toBe(34.4);
    });

    it('publication Example 3 (2026 figures): single, $132,000 → federal subtraction phased out to $5,250, allowances 0', () => {
      // Phase-out row "wages ≥ $130,000 and < $135,000 = $5,250"; federal withheld $21,098 is limited to it.
      // Wages > $100,000 single → allowances = 0. BASE = 132,000 − 5,250 − 2,910 = 123,840.
      // WH = 678 + (123,840 − 11,400) × 0.0875 = 678 + 9,838.50 = 10,516.50.
      const d = OR_DATA[year].data;
      expect(orFederalSubtractionLimit(d, 'single', 132000)).toBe(5250);
      expect(withhold(year, 132000, 1, { status: 'single', allowances: 4, ...entered(21098, 1) })).toBe(10516.5);
    });

    it('publication Example 4: married, withheld at the single rate, $175,000 → no federal subtraction, no allowances', () => {
      // Single phase-out ≥ $145,000 = $0. BASE = 175,000 − 0 − 2,910 = 172,090.
      // WH = 10,618 + (172,090 − 125,000) × 0.099 = 10,618 + 4,661.91 = 15,279.91.
      expect(withhold(year, 175000, 1, { status: 'married_single', allowances: 4, ...entered(30000, 1) })).toBe(15279.91);
    });

    it('married, 2 allowances, $80,000 monthly, $5,000 federal withheld → $407.44', () => {
      // ≥ $50,000 married schedule. BASE = 80,000 − 5,000 − 5,820 = 69,180.
      // 1,357 + (69,180 − 22,800) × 0.0875 = 1,357 + 4,058.25 = 5,415.25; − 2 × 263 = 4,889.25; ÷ 12 = 407.44.
      expect(withhold(year, 80000 / 12, 12, { status: 'married', allowances: 2, ...entered(5000, 12) })).toBe(407.44);
    });

    it('single with 3 allowances uses the married schedule: $40,000 biweekly, $2,000 federal → $63.53', () => {
      // Under $50,000, married schedule, $5,820 deduction. BASE = 40,000 − 2,000 − 5,820 = 32,180.
      // 1,620 + (32,180 − 22,800) × 0.0875 = 2,440.75; − 3 × 263 = 1,651.75; ÷ 26 = 63.528 → 63.53.
      expect(withhold(year, 40000 / 26, 26, { status: 'single', allowances: 3, ...entered(2000, 26) })).toBe(63.53);
    });

    it('federal withheld above the $8,750 cap is limited: single, 1 allowance, $120,000 annual, $20,000 federal', () => {
      // Wages > $100,000 single → allowances 0. BASE = 120,000 − 8,750 − 2,910 = 108,340.
      // 678 + (108,340 − 11,400) × 0.0875 = 678 + 8,482.25 = 9,160.25.
      expect(withhold(year, 120000, 1, { status: 'single', allowances: 1, ...entered(20000, 1) })).toBe(9160.25);
    });

    it('married over $200,000 loses allowances and the federal subtraction phases out: $260,000 semi-monthly → $880.97', () => {
      // Married phase-out ≥ $260,000 and < $270,000 = $5,250. BASE = 260,000 − 5,250 − 5,820 = 248,930.
      // 1,357 + (248,930 − 22,800) × 0.0875 = 1,357 + 19,786.375 = 21,143.375 → 21,143.38; allowances 0; ÷ 24 = 880.97.
      expect(withhold(year, 260000 / 24, 24, { status: 'married', allowances: 3, ...entered(40000, 24) })).toBe(880.97);
    });

    it('under-$50,000 schedule carries the printed $263 base: single, 0 allowances, $100 a week, no federal tax → $7.15', () => {
      // BASE = 5,200 − 0 − 2,910 = 2,290. WH = 263 + 2,290 × 0.0475 = 371.775 → 371.78; ÷ 52 = 7.149 → 7.15.
      expect(withhold(year, 100, 52, { status: 'single', allowances: 0, ...entered(0, 52) })).toBe(7.15);
    });

    it('wages below the standard deduction → $0, plus OR-W-4 extra withholding', () => {
      // $50 a week = $2,600 a year < $2,910 standard deduction → BASE ≤ 0 → nothing withheld.
      expect(withhold(year, 50, 52, { status: 'single', allowances: 1, ...entered(0, 52) })).toBe(0);
      expect(withhold(year, 50, 52, { status: 'single', allowances: 1, extra: 5, ...entered(0, 52) })).toBe(5);
    });

    it('supplemental (bonus) flat rate is 8%', () => {
      expect(oregon.supplementalRate(year)).toBe(0.08);
    });

    it('statewide transit tax: 0.1% of wages, no cap – biweekly $2,000 → $2.00; $1,000,000 annual → $1,000', () => {
      expect(locals(year, 2000, 26, {})).toEqual([expect.objectContaining({ key: 'or_transit', amount: 2 })]);
      expect(locals(year, 1000000, 1, {})[0]!.amount).toBe(1000);
    });

    it('Metro SHS / PFA: employer default withholds on wages over $200,000 – $260,000 monthly, Portland resident', () => {
      // Metro: 1% × (260,000 − 200,000) = 600 ÷ 12 = 50.00. PFA: 1.5% × 60,000 = 900 ÷ 12 = 75.00.
      const l = locals(year, 260000 / 12, 12, { metro: true, multnomah: true, joint: false, localMode: 'required' });
      expect(l.find((x) => x.key === 'metro_shs')!.amount).toBe(50);
      expect(l.find((x) => x.key === 'multnomah_pfa')!.amount).toBe(75);
    });

    it('PFA employer default above $400,000: 1.5% over $200,000 and 3% over $400,000 – $480,000 semi-monthly', () => {
      // PFA: 3,000 + 3% × 80,000 = 5,400 ÷ 24 = 225. Metro: 1% × 280,000 = 2,800 ÷ 24 = 116.67.
      const l = locals(year, 480000 / 24, 24, { metro: true, multnomah: true, localMode: 'required' });
      expect(l.find((x) => x.key === 'multnomah_pfa')!.amount).toBe(225);
      expect(l.find((x) => x.key === 'metro_shs')!.amount).toBe(116.67);
    });

    it('below $200,000 the employer default withholds nothing but the line shows the estimated tax due', () => {
      const l = locals(year, 150000 / 26, 26, { metro: true, multnomah: true, localMode: 'required' });
      expect(l.find((x) => x.key === 'metro_shs')!.amount).toBe(0);
      expect(l.find((x) => x.key === 'multnomah_pfa')!.amount).toBe(0);
      expect(l.find((x) => x.key === 'multnomah_pfa')!.note).toMatch(/Not withheld/);
      // Not in Metro or Multnomah: transit tax only.
      expect(locals(year, 150000 / 26, 26, { metro: false, multnomah: false }).map((x) => x.key)).toEqual(['or_transit']);
      // Opted out above $200,000: nothing withheld.
      expect(locals(year, 300000 / 12, 12, { metro: true, multnomah: true, localMode: 'optout' }).filter((x) => x.amount > 0).map((x) => x.key)).toEqual(['or_transit']);
    });

    it('Paid Leave Oregon: employee pays 0.6% (60% of 1%) up to the wage cap', () => {
      const p = oregon.leavePrograms(year)[0]!;
      expect(p.total_rate).toBe(0.01);
      expect(p.employee_rate).toBe(0.006);
      expect(leaveForPeriod(p, 2000, 0)).toBe(12);
      // At the cap: 0.6% × cap.
      expect(leaveAnnual(p, 500000)).toBe(Math.round(p.wage_cap! * 0.006 * 100) / 100);
    });
  });
}

describe('Oregon – year-specific figures', () => {
  it('2026: estimated federal withholding (standard W-4), single, 1 allowance, $2,000 biweekly → $129.14', () => {
    // Federal (Pub 15-T 2026): 52,000 − 8,600 = 43,400; 1,240 + 12% × 23,500 = 4,060 ÷ 26 = 156.15 × 26 = 4,059.90.
    // Oregon: BASE = 52,000 − 4,059.90 − 2,910 = 45,030.10; 678 + 33,630.10 × 0.0875 = 3,620.63; − 263 = 3,357.63; ÷ 26 = 129.14.
    expect(withhold(2026, 2000, 26, { status: 'single', allowances: 1 })).toBe(129.14);
  });
  it('2027: same worker with the 2027 federal tables → $129.37', () => {
    // Federal (Pub 15-T 2027): 43,400 → 1,280 + 12% × 22,600 = 3,992 ÷ 26 = 153.54 × 26 = 3,992.04.
    // Oregon: BASE = 52,000 − 3,992.04 − 2,910 = 45,097.96; 678 + 33,697.96 × 0.0875 = 3,626.57; − 263 = 3,363.57; ÷ 26 = 129.37.
    expect(withhold(2027, 2000, 26, { status: 'single', allowances: 1 })).toBe(129.37);
  });
  it('Metro SHS opt-in uses the indexed thresholds: $150,000 single → 2026 $8.46, 2027 $6.92 biweekly', () => {
    // 2026: 1% × (150,000 − 128,000) = 220 ÷ 26 = 8.46. 2027: 1% × (150,000 − 132,000) = 180 ÷ 26 = 6.92.
    // PFA (not indexed): 1.5% × (150,000 − 125,000) = 375 ÷ 26 = 14.42 both years.
    for (const [year, metro] of [[2026, 8.46], [2027, 6.92]] as const) {
      const l = locals(year, 150000 / 26, 26, { metro: true, multnomah: true, joint: false, localMode: 'optin' });
      expect(l.find((x) => x.key === 'metro_shs')!.amount).toBe(metro);
      expect(l.find((x) => x.key === 'multnomah_pfa')!.amount).toBe(14.42);
    }
  });
  it('Metro/PFA opt-in, joint filers, $300,000 annual 2027 → Metro $890, PFA $1,500', () => {
    // Metro: 1% × (300,000 − 211,000) = 890. PFA: 1.5% × (300,000 − 200,000) = 1,500 (second tier starts at $400,000).
    const l = locals(2027, 300000, 1, { metro: true, multnomah: true, joint: true, localMode: 'optin' });
    expect(l.find((x) => x.key === 'metro_shs')!.amount).toBe(890);
    expect(l.find((x) => x.key === 'multnomah_pfa')!.amount).toBe(1500);
  });
  it('Paid Leave Oregon wage cap: $184,500 in 2026, $192,300 in 2027', () => {
    expect(oregon.leavePrograms(2026)[0]!.wage_cap).toBe(184500);
    expect(oregon.leavePrograms(2027)[0]!.wage_cap).toBe(192300);
    expect(leaveAnnual(oregon.leavePrograms(2027)[0]!, 250000)).toBe(1153.8);
  });
  it('data status: 2026 verified, 2027 income tax pending (formulas not yet published)', () => {
    expect(OR_DATA[2026].meta.status).toBe('verified');
    expect(OR_DATA[2027].meta.status).toBe('pending');
  });
});
