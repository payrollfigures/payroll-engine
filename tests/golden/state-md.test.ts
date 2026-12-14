/**
 * Golden tests: Maryland withholding (Comptroller of Maryland percentage method, Employer Withholding
 * Guide revised December 2025), county / Baltimore City local tax, the special nonresident tax and
 * MD FAMLI. Expected values are hand-worked from the guide's formula and per-period amounts:
 *   biweekly: standard deduction $130.76, one exemption $123.08; weekly $65.38 / $61.54;
 *   semi-monthly $141.66 / $133.33; monthly $283.33 / $266.67; annual $3,400 / $3,200;
 *   daily $9.31 / $8.77 with brackets ÷ 364.
 * 2026 uses the guide's $3,400 standard deduction. The 2027 guide is not published, but the 2027
 * Form MW507 prints a $3,500 standard deduction, so the 2027 cases are scaled from $3,500; the rest
 * of the mechanics are carried forward (status "pending"). Local rates differ in 2027 for Montgomery
 * (brackets) and Cecil (2.72%).
 */
import { describe, expect, it } from 'vitest';
import { leaveAnnual, leaveForPeriod } from '../../src/leave';
import { MD_DATA, MD_FAMLI, maryland, mdExemptionValue } from '../../src/state/md';
import type { TaxYear } from '../../src/types';

type Inputs = Record<string, number | string | boolean>;
function ctx(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Inputs) {
  return { year, periods, wagesPerPeriod, inputs, federalStatus: 'single' as const, grossPerPeriod: wagesPerPeriod, ficaWagesPerPeriod: wagesPerPeriod };
}
const state = (year: TaxYear, w: number, p: number, i: Inputs) => maryland.withholding(ctx(year, w, p, i)).amount;
const local = (year: TaxYear, w: number, p: number, i: Inputs) => maryland.localTaxes!(ctx(year, w, p, i))[0]!;

describe('Maryland 2026 – state percentage method', () => {
  const year = 2026 as const;
  it('biweekly $3,000, single, 1 exemption → taxable $2,746.16, state $130.44', () => {
    // 3,000 − 130.76 − 123.08 = 2,746.16; × 4.75% = 130.4426 → 130.44.
    // Cross-check with the guide's 3.20% local table (first row 7.95%): 2,746.16 × 7.95% = 218.32 = 130.44 + 87.88.
    expect(state(year, 3000, 26, { status: 'single', exemptions: 1, county: 'howard' })).toBe(130.44);
  });
  it('monthly $12,000, single, 1 exemption: MW507 worksheet cuts the exemption to $800 → 0 exemptions → $568.25', () => {
    // Expected AGI 144,000 single → exemption value $800 (over 125,000, not over 150,000); 800 ÷ 3,200 → 0.
    // Taxable 12,000 − 283.33 = 11,716.67. 8,333.33 × 4.75% = 395.83; 2,083.33 × 5% = 104.17;
    // (11,716.67 − 10,416.67) × 5.25% = 68.25 → 568.25.
    expect(mdExemptionValue(MD_DATA[year].data, 'single', 144000)).toBe(800);
    expect(state(year, 12000, 12, { status: 'single', exemptions: 1 })).toBe(568.25);
  });
  it('weekly $4,000, joint, 3 exemptions: worksheet value $0 above $200,000 joint → $190.94', () => {
    // AGI 208,000 joint → $0 per exemption → 0 exemptions. Taxable 4,000 − 65.38 = 3,934.62.
    // Joint weekly brackets 2,884.62 / 3,365.38: 137.02 + 480.77 × 5% (24.04) + 569.24 × 5.25% (29.88) = 190.94.
    expect(state(year, 4000, 52, { status: 'joint', exemptions: 3 })).toBe(190.94);
  });
  it('married but withhold at Single rate: monthly $10,000, 2 exemptions → single schedule, $438.33', () => {
    // Worksheet uses the joint column (AGI 120,000 ≤ 150,000 → $3,200) → 2 exemptions.
    // Taxable 10,000 − 283.33 − 533.34 = 9,183.33; 8,333.33 × 4.75% = 395.83 + 850.00 × 5% = 42.50 → 438.33.
    expect(state(year, 10000, 12, { status: 'married_single', exemptions: 2 })).toBe(438.33);
  });
  it('daily $200, single, 1 exemption → taxable $181.92 → $8.64 state', () => {
    // 200 − 9.31 − 8.77 = 181.92 × 4.75% = 8.641 → 8.64.
    expect(state(year, 200, 260, { status: 'single', exemptions: 1 })).toBe(8.64);
  });
  it('weekly wages under $96 → no withholding', () => {
    expect(state(year, 90, 52, { status: 'single', exemptions: 0 })).toBe(0);
    expect(local(year, 90, 52, { status: 'single', exemptions: 0, county: 'baltimore_city' }).amount).toBe(0);
  });
  it('high earner, $1,200,000 single, annual → 6.50% top bracket, $71,216.50', () => {
    // 0 exemptions (worksheet). Taxable 1,196,600: 4,750 + 1,250 + 1,312.50 + 5,500 + 14,375 + 31,250
    // + 196,600 × 6.5% (12,779) = 71,216.50.
    expect(state(year, 1200000, 1, { status: 'single', exemptions: 1 })).toBe(71216.5);
  });
  it('worksheet off: number entered is used as MW507 line 1; plus $15 line 2 extra', () => {
    // Biweekly 4,000 − 130.76 − 123.08 = 3,746.16 × 4.75% = 177.94; + 15 = 192.94.
    expect(state(year, 4000, 26, { status: 'single', exemptions: 1, worksheet: false, extra: 15 })).toBe(192.94);
  });
  it('bonus (lump sum) state rate is 6.50%', () => {
    expect(maryland.supplementalRate(year)).toBe(0.065);
  });

  describe('Maryland 2026 – local and nonresident tax', () => {
    it('Baltimore City 3.20% on the daily $200 case → $5.82', () => {
      expect(local(year, 200, 260, { status: 'single', exemptions: 1, county: 'baltimore_city' }).amount).toBe(5.82);
    });
    it('Anne Arundel graduated: semi-monthly $5,000 single → $137.84', () => {
      // AGI 120,000 single → exemption value $1,600 → 0 exemptions. Taxable 5,000 − 141.66 = 4,858.34.
      // 2,083.33 × 2.70% = 56.25; (4,858.34 − 2,083.33) × 2.94% = 81.59 → 137.84.
      expect(state(year, 5000, 24, { status: 'single', exemptions: 1 })).toBe(232.5);
      expect(local(year, 5000, 24, { status: 'single', exemptions: 1, county: 'anne_arundel' }).amount).toBe(137.84);
    });
    it('Frederick: rate of the income band on all taxable income – $40,000 annual single → 2.75% × 33,400', () => {
      // 40,000 − 3,400 − 3,200 = 33,400 (over 25,000, not over 50,000) → 2.75% = 918.50; state 4.75% = 1,586.50.
      expect(state(year, 40000, 1, { status: 'single', exemptions: 1 })).toBe(1586.5);
      expect(local(year, 40000, 1, { status: 'single', exemptions: 1, county: 'frederick' }).amount).toBe(918.5);
    });
    it('Worcester 2.25% on the $1.2M case → $26,923.50', () => {
      expect(local(year, 1200000, 1, { status: 'single', exemptions: 1, county: 'worcester' }).amount).toBe(26923.5);
    });
    it('nonresident: biweekly $4,000 single → 2.25% special nonresident tax, no county tax', () => {
      // AGI 104,000 single → $1,600 → 0 exemptions. Taxable 4,000 − 130.76 = 3,869.24.
      // State 3,846.15 × 4.75% + 23.09 × 5% = 183.85; nonresident 3,869.24 × 2.25% = 87.06.
      const l = local(year, 4000, 26, { status: 'single', exemptions: 1, residency: 'nonresident', county: 'howard' });
      expect(state(year, 4000, 26, { status: 'single', exemptions: 1, residency: 'nonresident' })).toBe(183.85);
      expect(l.key).toBe('md_nonresident');
      expect(l.amount).toBe(87.06);
    });
  });
});

describe('Maryland 2027 – state percentage method with the 2027 $3,500 MW507 deduction', () => {
  const year = 2027 as const;
  it('biweekly $3,000, single, 1 exemption → taxable $2,742.31, state $130.26', () => {
    // 3,000 − 134.61 − 123.08 = 2,742.31; × 4.75% = 130.2597 → 130.26.
    expect(state(year, 3000, 26, { status: 'single', exemptions: 1, county: 'howard' })).toBe(130.26);
  });
  it('monthly $12,000, single, 1 exemption: worksheet cuts the exemption to $800 → 0 exemptions → $567.81', () => {
    // Taxable 12,000 − 291.66 = 11,708.34. 8,333.33 × 4.75% = 395.83;
    // 2,083.34 × 5% = 104.17; 1,291.67 × 5.25% = 67.81 → 567.81.
    expect(mdExemptionValue(MD_DATA[year].data, 'single', 144000)).toBe(800);
    expect(state(year, 12000, 12, { status: 'single', exemptions: 1 })).toBe(567.81);
  });
  it('weekly $4,000, joint, 3 exemptions: worksheet value $0 above $200,000 joint → $190.84', () => {
    // Taxable 4,000 − 67.30 = 3,932.70. 137.02 + 480.76 × 5% (24.04) + 567.32 × 5.25% (29.78) = 190.84.
    expect(state(year, 4000, 52, { status: 'joint', exemptions: 3 })).toBe(190.84);
  });
  it('married but withhold at Single rate: monthly $10,000, 2 exemptions → $437.92', () => {
    // Taxable 10,000 − 291.66 − 533.34 = 9,175.00; 395.83 + 841.67 × 5% (42.08) = 437.92.
    expect(state(year, 10000, 12, { status: 'married_single', exemptions: 2 })).toBe(437.92);
  });
  it('daily $200, single, 1 exemption → taxable $181.62 → $8.63 state', () => {
    // 200 − 9.61 − 8.77 = 181.62 × 4.75% = 8.627 → 8.63.
    expect(state(year, 200, 260, { status: 'single', exemptions: 1 })).toBe(8.63);
  });
  it('weekly wages under $96 → no withholding', () => {
    expect(state(year, 90, 52, { status: 'single', exemptions: 0 })).toBe(0);
    expect(local(year, 90, 52, { status: 'single', exemptions: 0, county: 'baltimore_city' }).amount).toBe(0);
  });
  it('high earner, $1,200,000 single, annual → 6.50% top bracket, $71,210.00', () => {
    // Taxable 1,196,500: 58,437.50 + 196,500 × 6.5% (12,772.50) = 71,210.00.
    expect(state(year, 1200000, 1, { status: 'single', exemptions: 1 })).toBe(71210);
  });
  it('worksheet off: number entered is used as MW507 line 1; plus $15 line 2 extra', () => {
    // 4,000 − 134.61 − 123.08 = 3,742.31 × 4.75% = 177.76; + 15 = 192.76.
    expect(state(year, 4000, 26, { status: 'single', exemptions: 1, worksheet: false, extra: 15 })).toBe(192.76);
  });
  it('bonus (lump sum) state rate is 6.50%', () => {
    expect(maryland.supplementalRate(year)).toBe(0.065);
  });

  describe('Maryland 2027 – local and nonresident tax', () => {
    it('Baltimore City 3.20% on the daily $200 case → $5.81', () => {
      expect(local(year, 200, 260, { status: 'single', exemptions: 1, county: 'baltimore_city' }).amount).toBe(5.81);
    });
    it('Anne Arundel graduated: semi-monthly $5,000 single → $137.71', () => {
      // State: 4,166.67 × 4.75% + 687.50 × 5% = 232.29. Local: 2,083.33 × 2.70% + 2,770.84 × 2.94% = 137.71.
      expect(state(year, 5000, 24, { status: 'single', exemptions: 1 })).toBe(232.29);
      expect(local(year, 5000, 24, { status: 'single', exemptions: 1, county: 'anne_arundel' }).amount).toBe(137.71);
    });
    it('Frederick: rate of the income band on all taxable income – $40,000 annual single → 2.75% × 33,300', () => {
      // 40,000 − 3,500 − 3,200 = 33,300 → 2.75% = 915.75; state 4.75% = 1,581.75.
      expect(state(year, 40000, 1, { status: 'single', exemptions: 1 })).toBe(1581.75);
      expect(local(year, 40000, 1, { status: 'single', exemptions: 1, county: 'frederick' }).amount).toBe(915.75);
    });
    it('Worcester 2.25% on the $1.2M case → $26,921.25', () => {
      expect(local(year, 1200000, 1, { status: 'single', exemptions: 1, county: 'worcester' }).amount).toBe(26921.25);
    });
    it('nonresident: biweekly $4,000 single → 2.25% special nonresident tax, no county tax', () => {
      // Taxable 4,000 − 134.61 = 3,865.39. State 182.69 + 0.96 = 183.65; nonresident 86.97.
      const l = local(year, 4000, 26, { status: 'single', exemptions: 1, residency: 'nonresident', county: 'howard' });
      expect(state(year, 4000, 26, { status: 'single', exemptions: 1, residency: 'nonresident' })).toBe(183.65);
      expect(l.key).toBe('md_nonresident');
      expect(l.amount).toBe(86.97);
    });
  });
});

describe('Maryland 2026 vs 2027 – county changes', () => {
  it('Montgomery 2026: flat 3.20% → biweekly $3,000 single = $87.88', () => {
    // 2,746.16 × 3.20% = 87.877 → 87.88.
    expect(local(2026, 3000, 26, { status: 'single', exemptions: 1, county: 'montgomery' }).amount).toBe(87.88);
  });
  it('Montgomery 2027: 2.70% / 3.00% / 3.30% brackets → biweekly $3,000 single = $76.50', () => {
    // Taxable 2,742.31: 1,923.08 × 2.70% = 51.92; 819.23 × 3.00% = 24.58 → 76.50.
    expect(local(2027, 3000, 26, { status: 'single', exemptions: 1, county: 'montgomery' }).amount).toBe(76.5);
  });
  it('Montgomery 2027: $300,000 annual single → $9,184.50 local, $15,486.25 state', () => {
    // Taxable 296,500: 50,000 × 2.7% + 100,000 × 3% + 146,500 × 3.3% = 9,184.50.
    // State: 4,750 + 1,250 + 1,312.50 + 5,500 + 46,500 × 5.75% (2,673.75) = 15,486.25.
    expect(local(2027, 300000, 1, { status: 'single', exemptions: 1, county: 'montgomery' }).amount).toBe(9184.5);
    expect(state(2027, 300000, 1, { status: 'single', exemptions: 1 })).toBe(15486.25);
  });
  it('Cecil 2.74% in 2026 and 2.72% in 2027 (biweekly $3,000 single)', () => {
    // 2,746.16 × 2.74% = 75.24; 2,742.31 × 2.72% = 74.59.
    expect(local(2026, 3000, 26, { status: 'single', exemptions: 1, county: 'cecil' }).amount).toBe(75.24);
    expect(local(2027, 3000, 26, { status: 'single', exemptions: 1, county: 'cecil' }).amount).toBe(74.59);
  });
  it('all 23 counties plus Baltimore City are in the selector', () => {
    for (const y of [2026, 2027] as const) expect(MD_DATA[y].data.counties).toHaveLength(24);
  });
});

describe('Maryland FAMLI', () => {
  it('2026: not withheld (contributions start Jan 1, 2027)', () => {
    expect(maryland.leavePrograms(2026)).toEqual([]);
    expect(MD_FAMLI[2026].data.employee_rate).toBe(0);
  });
  it('2027: 0.45% employee share of the 0.9% rate, capped at the $192,300 Social Security wage base', () => {
    const p = maryland.leavePrograms(2027)[0]!;
    expect(p.employee_rate).toBe(0.0045);
    expect(p.total_rate).toBe(0.009);
    expect(p.wage_cap).toBe(192300);
    expect(leaveForPeriod(p, 2000)).toBe(9); // 2,000 × 0.45%
    expect(leaveAnnual(p, 250000)).toBe(865.35); // 192,300 × 0.45%
  });
  it('2027: nothing withheld when the employer pays the employee share', () => {
    expect(maryland.leavePrograms(2027, { famliEmployerPays: true })).toEqual([]);
  });
});
