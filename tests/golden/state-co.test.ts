/**
 * Golden tests: Colorado withholding (DR 1098), occupational privilege taxes and FAMLI, 2026 and 2027.
 * The DOR publishes no worked examples, so each case is worked by hand from the DR 1098 lines:
 *   2027 (DR 1098, 11/17/26): 1e = wages × periods − allowance; line 2 = Column D + (1e − Column B) × Column E;
 *        3b = line 2 − DR 0004 Line 3; 3c = 3b ÷ periods; + Line 4 extra.
 *   2026 (DR 1098, 10/21/25): (wages × periods − allowance) × 4.40% ÷ periods + Line 3 extra.
 * Default allowances: 2027 $5,500 single / $11,000 MFJ / $8,500 HOH; 2026 $11,000 MFJ, $5,500 otherwise.
 */
import { describe, expect, it } from 'vitest';
import { colorado, coOptForPeriod, CO_DATA, CO_FAMLI } from '../../src/state/co';
import type { FilingStatus, TaxYear } from '../../src/types';

function withhold(year: TaxYear, wagesPerPeriod: number, periods: number, federalStatus: FilingStatus, inputs: Record<string, number | string | boolean> = {}) {
  return colorado.withholding({ year, periods, wagesPerPeriod, inputs, federalStatus }).amount;
}
function locals(year: TaxYear, gross: number, periods: number, city: string) {
  return colorado.localTaxes!({ year, periods, wagesPerPeriod: gross, grossPerPeriod: gross, ficaWagesPerPeriod: gross, inputs: { city }, federalStatus: 'single' });
}

describe('Colorado 2027 – DR 1098 graduated table', () => {
  it('$60,000 single, biweekly, W-4 only → $83.23', () => {
    // 1e = 60,000 − 5,500 = 54,500 (bracket 2); 925 + 0.042 × (54,500 − 25,001) = 925 + 1,238.958 = 2,163.958; ÷ 26 = 83.229
    expect(withhold(2027, 60000 / 26, 26, 'single')).toBe(83.23);
  });
  it('$100,000 married filing jointly, monthly → $301.08', () => {
    // 1e = 100,000 − 11,000 = 89,000; 925 + 0.042 × 63,999 = 3,612.958; ÷ 12 = 301.080
    expect(withhold(2027, 100000 / 12, 12, 'mfj')).toBe(301.08);
  });
  it('$40,000 head of household, weekly → $23.04 (new $8,500 HOH allowance)', () => {
    // 1e = 40,000 − 8,500 = 31,500; 925 + 0.042 × 6,499 = 1,197.958; ÷ 52 = 23.038
    expect(withhold(2027, 40000 / 52, 52, 'hoh')).toBe(23.04);
  });
  it('DR 0004 Line 2 $14,500 and Line 3 tax credit $600, $45,000 semi-monthly → $23.16', () => {
    // 1e = 45,000 − 14,500 = 30,500; 925 + 0.042 × 5,499 = 1,155.958; − 600 = 555.958; ÷ 24 = 23.165
    expect(withhold(2027, 45000 / 24, 24, 'single', { useDr0004: true, dr0004Line2: 14500, taxCredit: 600 })).toBe(23.16);
  });
  it('DR 0004 Line 2 of zero is used as zero, plus $10 Line 4 → $89.19', () => {
    // 1e = 2,000 × 26 = 52,000; 925 + 0.042 × 26,999 = 2,058.958; ÷ 26 = 79.191; + 10
    expect(withhold(2027, 2000, 26, 'mfj', { useDr0004: true, dr0004Line2: 0, extra: 10 })).toBe(89.19);
  });
  it('bracket 1: $400 a week single → $10.89', () => {
    // 1e = 20,800 − 5,500 = 15,300; 0.037 × 15,300 = 566.10; ÷ 52 = 10.886
    expect(withhold(2027, 400, 52, 'single')).toBe(10.89);
  });
  it('high earner, $1,200,000 single, annual → 8.4% bracket', () => {
    // 1e = 1,194,500; 59,925 + 0.084 × (1,194,500 − 1,000,001) = 59,925 + 16,337.916 = 76,262.916
    expect(withhold(2027, 1200000, 1, 'single')).toBe(76262.92);
  });
  it('tax credit larger than tentative withholding → $0', () => {
    expect(withhold(2027, 500, 52, 'single', { taxCredit: 5000 })).toBe(0);
  });
  it('no flat supplemental rate', () => {
    expect(colorado.supplementalRate(2027)).toBeNull();
  });
});

describe('Colorado 2026 – DR 1098 flat 4.40%', () => {
  it('$60,000 single, biweekly → $92.23', () => {
    // (60,000 − 5,500) × 0.044 = 2,398; ÷ 26 = 92.231
    expect(withhold(2026, 60000 / 26, 26, 'single')).toBe(92.23);
  });
  it('$100,000 married filing jointly, monthly → $326.33', () => {
    // (100,000 − 11,000) × 0.044 = 3,916; ÷ 12 = 326.333
    expect(withhold(2026, 100000 / 12, 12, 'mfj')).toBe(326.33);
  });
  it('$40,000 head of household, weekly uses the $5,500 "otherwise" amount → $29.19', () => {
    // (40,000 − 5,500) × 0.044 = 1,518; ÷ 52 = 29.192
    expect(withhold(2026, 40000 / 52, 52, 'hoh')).toBe(29.19);
  });
  it('DR 0004 Line 2 $20,000, $50,000 semi-monthly, $15 Line 3 extra → $70.00', () => {
    // (50,000 − 20,000) × 0.044 = 1,320; ÷ 24 = 55; + 15
    expect(withhold(2026, 50000 / 24, 24, 'single', { useDr0004: true, dr0004Line2: 20000, extra: 15 })).toBe(70);
  });
  it('wages below the allowance → $0', () => {
    // 100 × 52 = 5,200 < 5,500
    expect(withhold(2026, 100, 52, 'single')).toBe(0);
  });
  it('$500,000 single, annual → $21,758', () => {
    // (500,000 − 5,500) × 0.044 = 21,758
    expect(withhold(2026, 500000, 1, 'single')).toBe(21758);
  });
  it('the 2026 tax credit input is ignored (no DR 0004 Line 3 credit in 2026)', () => {
    expect(withhold(2026, 60000 / 26, 26, 'single', { taxCredit: 1000 })).toBe(92.23);
  });
});

describe('Colorado occupational privilege taxes', () => {
  for (const year of [2026, 2027] as const) {
    it(`${year}: Denver, $2,000 biweekly → $5.75 × 12 ÷ 26 = $2.65`, () => {
      const l = locals(year, 2000, 26, 'denver');
      expect(l).toHaveLength(1);
      expect(l[0]!.amount).toBe(2.65);
      expect(l[0]!.key).toBe('co_opt_denver');
    });
  }
  it('Denver, $100 a week (≈ $433 a month, under $500) → none', () => {
    expect(locals(2027, 100, 52, 'denver')).toEqual([]);
  });
  it('Greenwood Village, exactly $250 a month → $2.00 (threshold is "$250 or more")', () => {
    expect(locals(2027, 250, 12, 'greenwood_village')[0]!.amount).toBe(2);
  });
  it('Glendale, exactly $750 a month → none ("more than $750"); $750.01 → $5.00', () => {
    expect(locals(2027, 750, 12, 'glendale')).toEqual([]);
    expect(locals(2027, 750.01, 12, 'glendale')[0]!.amount).toBe(5);
  });
  it('Sheridan, $50 a week (no stated threshold) → $3 × 12 ÷ 52 = $0.69', () => {
    expect(locals(2027, 50, 52, 'sheridan')[0]!.amount).toBe(0.69);
  });
  it('Aurora repealed its OPT on 1 Jan 2025 → none', () => {
    expect(locals(2027, 5000, 12, 'aurora')).toEqual([]);
    expect(CO_DATA[2027].data.opt.find((c) => c.key === 'aurora')!.active).toBe(false);
  });
  it('no city selected → none', () => {
    expect(locals(2027, 5000, 12, 'none')).toEqual([]);
  });
  it('coOptForPeriod: Denver weekly $1,000 → $1.33', () => {
    const denver = CO_DATA[2027].data.opt.find((c) => c.key === 'denver')!;
    // 5.75 × 12 ÷ 52 = 1.3269
    expect(coOptForPeriod(denver, 1000, 52)).toBe(1.33);
  });
});

describe('Colorado FAMLI', () => {
  it('2027: 0.86% total, 0.43% employee share, capped at the $192,300 wage base', () => {
    const p = colorado.leavePrograms(2027)[0]!;
    expect(p.total_rate).toBe(0.0086);
    expect(p.employee_rate).toBe(0.0043);
    expect(p.wage_cap).toBe(192300);
  });
  it('2026: 0.88% total, 0.44% employee share, capped at $184,500', () => {
    const p = colorado.leavePrograms(2026)[0]!;
    expect(p.total_rate).toBe(0.0088);
    expect(p.employee_rate).toBe(0.0044);
    expect(p.wage_cap).toBe(184500);
  });
  it('employer pays the whole premium → no employee deduction', () => {
    expect(colorado.leavePrograms(2027, { famli: 'employer_pays' })).toEqual([]);
  });
  it('meta covers the state file and FAMLI for each year', () => {
    expect(colorado.meta(2027)).toEqual([CO_DATA[2027].meta, CO_FAMLI[2027].meta]);
  });
});
