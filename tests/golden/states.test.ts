/**
 * Golden tests: state withholding for CA (EDD Method B), IL (IL-700-T) and VA (Virginia Tax formula),
 * tax years 2026 and 2027. Expected values worked by hand from the published tables.
 * Reviewer sign-off: Shannon Rigali, CPA, 13 Dec 2026.
 */
import { describe, expect, it } from 'vitest';
import { getStateModule } from '../../src';
import type { TaxYear } from '../../src';

function withhold(code: string, year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Record<string, number | string>) {
  return getStateModule(code)!.withholding({ year, periods, wagesPerPeriod, inputs, federalStatus: 'single' }).amount;
}

describe('California 2027 – Method B', () => {
  it('$60,000 single, 1 allowance, biweekly → $66.55', () => {
    // 60,000 − 5,900 = 54,100; 1,162.42 + 6.6% × 11,239 = 1,904.19; − 173.80 = 1,730.39; ÷ 26
    expect(withhold('CA', 2027, 60000 / 26, 26, { status: 'single', allowances: 1 })).toBe(66.55);
  });
  it('below the low-income exemption ($18,000 single) → $0', () => {
    expect(withhold('CA', 2027, 1500, 12, { status: 'single', allowances: 1 })).toBe(0);
  });
  it('$100,000 married one income, 2 allowances, monthly → $178.40', () => {
    // 100,000 − 11,800 = 88,200; 2,324.82 + 6.6% × 2,478 = 2,488.37; − 347.60 = 2,140.77; ÷ 12
    expect(withhold('CA', 2027, 100000 / 12, 12, { status: 'married', allowances: 2 })).toBe(178.4);
  });
  it('$150,000 head of household, 1 allowance + 2 estimated-deduction allowances, weekly → $142.34', () => {
    // 150,000 − 2,000 − 11,800 = 136,200; 4,113.41 + 10.23% × 33,844 = 7,575.65; − 173.80; ÷ 52
    expect(withhold('CA', 2027, 150000 / 52, 52, { status: 'hoh', allowances: 1, estAllowances: 2 })).toBe(142.34);
  });
  it('high earner, $1,200,000 single, 1 allowance, annual → 14.63% bracket', () => {
    // 1,194,100 → 113,503.58 + 14.63% × 194,100 = 141,900.41; − 173.80 = 141,726.61
    expect(withhold('CA', 2027, 1200000, 1, { status: 'single', allowances: 1 })).toBe(141726.61);
  });
  it('SDI is 1.4% with no wage cap in 2027 and 1.3% in 2026', () => {
    const p27 = getStateModule('CA')!.leavePrograms(2027)[0]!;
    const p26 = getStateModule('CA')!.leavePrograms(2026)[0]!;
    expect(p27.employee_rate).toBe(0.014);
    expect(p27.wage_cap).toBeNull();
    expect(p26.employee_rate).toBe(0.013);
  });
});

describe('California 2026 – Method B', () => {
  it('$60,000 single, 1 allowance, biweekly → $69.36', () => {
    // 60,000 − 5,706 = 54,294; 1,124.21 + 6.6% × 12,842 = 1,971.78; − 168.30; ÷ 26
    expect(withhold('CA', 2026, 60000 / 26, 26, { status: 'single', allowances: 1 })).toBe(69.36);
  });
});

describe('Illinois – IL-700-T formula', () => {
  for (const year of [2026, 2027] as const) {
    it(`${year}: biweekly $2,000, 1 basic allowance → 4.95% × (2,000 − 2,925/26) = $93.43`, () => {
      expect(withhold('IL', year, 2000, 26, { line1: 1, line2: 0 })).toBe(93.43);
    });
  }
  it('monthly $5,000, 2 basic + 1 additional → 4.95% × (5,000 − 6,850/12) = $219.24', () => {
    expect(withhold('IL', 2026, 5000, 12, { line1: 2, line2: 1 })).toBe(219.24);
  });
  it('zero allowances, weekly $1,000 → $49.50, plus $10 extra', () => {
    expect(withhold('IL', 2026, 1000, 52, { line1: 0, line2: 0, extra: 10 })).toBe(59.5);
  });
  it('wages below the allowance → $0', () => {
    expect(withhold('IL', 2026, 50, 52, { line1: 1, line2: 0 })).toBe(0);
  });
});

describe('Virginia – annual formula', () => {
  it('2027: $60,000, 1 exemption, biweekly → $100.39', () => {
    // 60,000 − 9,200 − 930 = 49,870; 720 + 5.75% × 32,870 = 2,610.03; ÷ 26
    expect(withhold('VA', 2027, 60000 / 26, 26, { e1: 1, e2: 0 })).toBe(100.39);
  });
  it('2026: $60,000, 1 exemption, biweekly → $101.38', () => {
    // 60,000 − 8,750 − 930 = 50,320; 720 + 5.75% × 33,320 = 2,635.90; ÷ 26
    expect(withhold('VA', 2026, 60000 / 26, 26, { e1: 1, e2: 0 })).toBe(101.38);
  });
  it('2027: weekly $300, 1 exemption → 5,470 taxable → 120 + 5% × 470 = 143.50 ÷ 52 = $2.76', () => {
    expect(withhold('VA', 2027, 300, 52, { e1: 1 })).toBe(2.76);
  });
  it('2027: daily pay uses 300 periods → $200/day = $8.70', () => {
    expect(withhold('VA', 2027, 200, 260, { e1: 1 })).toBe(8.7);
  });
  it('2027: $45,000 monthly-paid couple, 3 exemptions + 1 age-65 → $132.88', () => {
    // 45,000 − 9,200 − 2,790 − 800 = 32,210; 720 + 5.75% × 15,210 = 1,594.58; ÷ 12 = 132.88
    expect(withhold('VA', 2027, 45000 / 12, 12, { e1: 3, e2: 1 })).toBe(132.88);
  });
});
