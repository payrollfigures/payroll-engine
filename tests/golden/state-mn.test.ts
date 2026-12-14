/**
 * Golden tests: Minnesota withholding (Computer Formula, Withholding Instruction Booklet p. 34) and
 * Minnesota Paid Leave, 2026 and 2027. Worked by hand from the published chart:
 *   annual = wages × periods (daily = 360); − allowances × $5,300 (2026) / $5,500 (2027);
 *   chart: Add + rate × (result − lower bound); ÷ periods. Optional whole-dollar rounding not applied.
 */
import { describe, expect, it } from 'vitest';
import { minnesota, MN_DATA, MN_PAID_LEAVE } from '../../src/state/mn';
import type { TaxYear } from '../../src/types';

function withhold(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Record<string, number | string>) {
  return minnesota.withholding({ year, periods, wagesPerPeriod, inputs, federalStatus: 'single' }).amount;
}

describe('Minnesota 2027 – Computer Formula', () => {
  it('$60,000 single, 2 allowances, biweekly → $96.42', () => {
    // 60,000 − 11,000 = 49,000; 1,839.87 + 6.80% × (49,000 − 39,190) = 1,839.87 + 667.08 = 2,506.95; ÷ 26 = 96.421
    expect(withhold(2027, 60000 / 26, 26, { status: 'single', allowances: 2 })).toBe(96.42);
  });
  it('$100,000 married, 4 allowances, monthly → $295.68', () => {
    // 100,000 − 22,000 = 78,000; 2,689.98 + 6.80% × (78,000 − 65,380) = 2,689.98 + 858.16 = 3,548.14; ÷ 12 = 295.678
    expect(withhold(2027, 100000 / 12, 12, { status: 'married', allowances: 4 })).toBe(295.68);
  });
  it('no W-4MN (single, 0 allowances), $30,000 weekly → $25.93', () => {
    // 30,000 − 0 = 30,000; 5.35% × (30,000 − 4,800) = 1,348.20; ÷ 52 = 25.927
    expect(withhold(2027, 30000 / 52, 52, { status: 'single', allowances: 0 })).toBe(25.93);
  });
  it('married but withhold at higher single rate, 3 allowances, $150,000 semi-monthly → $350.75', () => {
    // 150,000 − 16,500 = 133,500; single chart: 7,183.99 + 7.85% × (133,500 − 117,780) = 7,183.99 + 1,234.02 = 8,418.01; ÷ 24 = 350.750
    expect(withhold(2027, 150000 / 24, 24, { status: 'married_single', allowances: 3 })).toBe(350.75);
  });
  it('high earner, $400,000 single, 1 allowance, annual → 9.85% bracket', () => {
    // 400,000 − 5,500 = 394,500; 14,779.65 + 9.85% × (394,500 − 214,540) = 14,779.65 + 17,726.06 = 32,505.71
    expect(withhold(2027, 400000, 1, { status: 'single', allowances: 1 })).toBe(32505.71);
  });
  it('daily pay uses 360 periods: $200 a day, single, 1 allowance → $10.27', () => {
    // 200 × 360 = 72,000 − 5,500 = 66,500; 1,839.87 + 6.80% × 27,310 = 3,696.95; ÷ 360 = 10.269
    expect(withhold(2027, 200, 260, { status: 'single', allowances: 1 })).toBe(10.27);
  });
  it('wages below the allowances → $0, plus $20 line 2 extra', () => {
    // 80 × 52 = 4,160 < 5,500
    expect(withhold(2027, 80, 52, { status: 'single', allowances: 1 })).toBe(0);
    expect(withhold(2027, 80, 52, { status: 'single', allowances: 1, extra: 20 })).toBe(20);
  });
  it('supplemental flat rate is 6.25%', () => {
    expect(minnesota.supplementalRate(2027)).toBe(0.0625);
  });
});

describe('Minnesota 2026 – Computer Formula', () => {
  it('$60,000 single, 2 allowances, biweekly → $98.33', () => {
    // 60,000 − 10,600 = 49,400; 1,782.09 + 6.80% × (49,400 − 38,010) = 1,782.09 + 774.52 = 2,556.61; ÷ 26 = 98.331
    expect(withhold(2026, 60000 / 26, 26, { status: 'single', allowances: 2 })).toBe(98.33);
  });
  it('$100,000 married, 4 allowances, monthly → $304.39', () => {
    // 100,000 − 21,200 = 78,800; 2,605.45 + 6.80% × 15,400 = 3,652.65; ÷ 12 = 304.3875
    expect(withhold(2026, 100000 / 12, 12, { status: 'married', allowances: 4 })).toBe(304.39);
  });
  it('single, 0 allowances, $30,000 weekly → $26.03', () => {
    // 5.35% × (30,000 − 4,700) = 1,353.55; ÷ 52 = 26.030
    expect(withhold(2026, 30000 / 52, 52, { status: 'single', allowances: 0 })).toBe(26.03);
  });
  it('married but higher single rate, 3 allowances, $150,000 semi-monthly → $355.25', () => {
    // 150,000 − 15,900 = 134,100; 6,958.25 + 7.85% × (134,100 − 114,130) = 6,958.25 + 1,567.645 = 8,525.895; ÷ 24 = 355.246
    expect(withhold(2026, 150000 / 24, 24, { status: 'married_single', allowances: 3 })).toBe(355.25);
  });
  it('high earner, $400,123 single, 1 allowance, annual → $32,732.11', () => {
    // 400,123 − 5,300 = 394,823; 14,315.27 + 9.85% × (394,823 − 207,850) = 14,315.27 + 18,416.8405 = 32,732.1105
    expect(withhold(2026, 400123, 1, { status: 'single', allowances: 1 })).toBe(32732.11);
  });
  it('married, top of the 5.35% band: $63,400 after allowances, annual → $2,605.45', () => {
    // 63,400 + 2 × 5,300 = 74,000 wages; 5.35% × (63,400 − 14,700) = 2,605.45
    expect(withhold(2026, 74000, 1, { status: 'married', allowances: 2 })).toBe(2605.45);
  });
});

describe('Minnesota Paid Leave', () => {
  it('2027: 0.88% total, employee share 0.44%, capped at the $192,300 wage base', () => {
    const p = minnesota.leavePrograms(2027)[0]!;
    expect(p.total_rate).toBe(0.0088);
    expect(p.employee_rate).toBe(0.0044);
    expect(p.wage_cap).toBe(192300);
  });
  it('2026: 0.88% total, 0.44% employee share, capped at $184,500', () => {
    const p = minnesota.leavePrograms(2026)[0]!;
    expect(p.employee_rate).toBe(0.0044);
    expect(p.wage_cap).toBe(184500);
  });
  it('employer pays the whole premium → no employee deduction', () => {
    expect(minnesota.leavePrograms(2027, { paidLeave: 'employer_pays' })).toEqual([]);
  });
  it('meta covers the withholding file and Paid Leave', () => {
    expect(minnesota.meta(2026)).toEqual([MN_DATA[2026].meta, MN_PAID_LEAVE[2026].meta]);
  });
});
