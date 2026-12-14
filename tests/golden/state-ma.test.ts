/**
 * Golden tests: Massachusetts (DOR Circular M percentage method, Rev. 12/25) and MA PFML.
 * The 2027 Circular M is not published yet, so the 2027 file carries the 2026 figures forward
 * and both years give the same withholding. Each case is worked by hand from Circular M p. 12:
 * wages − min(SS+Medicare, $2,000 ÷ periods) − exemption factor, × periods, 5% (9% above
 * $1,107,750), ÷ periods, − head-of-household / blindness tax values.
 */
import { describe, expect, it } from 'vitest';
import { massachusetts, MA_PFML } from '../../src/state/ma';
import { leaveAnnual, leaveForPeriod } from '../../src/leave';
import type { TaxYear } from '../../src/types';

function withhold(year: TaxYear, wagesPerPeriod: number, periods: number, inputs: Record<string, number | string | boolean>) {
  return massachusetts.withholding({ year, periods, wagesPerPeriod, inputs, federalStatus: 'single' }).amount;
}

for (const year of [2026, 2027] as const) {
  describe(`Massachusetts ${year} – Circular M percentage method`, () => {
    it('weekly $1,000, 1 exemption → $43.83', () => {
      // FICA 76.50 > cap 2,000/52 = 38.46 → 38.46; factor $85
      // 1,000 − 38.46 − 85 = 876.54; × 52 = 45,580.08; × 5% = 2,279.004; ÷ 52 = 43.827
      expect(withhold(year, 1000, 52, { personal: '1' })).toBe(43.83);
    });
    it('biweekly $2,500, married with spouse ("4") and 2 dependents = 7 exemptions → $101.30', () => {
      // FICA 191.25 > cap 2,000/26 = 76.92; factor $38 × 7 + $131 = $397
      // 2,500 − 76.92 − 397 = 2,026.08; × 26 = 52,678.08; × 5% = 2,633.904; ÷ 26 = 101.304
      expect(withhold(year, 2500, 26, { personal: '1', spouse: '4', dependents: 2 })).toBe(101.3);
    });
    it('semi-monthly $3,000, 1 exemption, head of household and blind → $127.10', () => {
      // cap 2,000/24 = 83.33; factor $183; 3,000 − 83.33 − 183 = 2,733.67; × 24 = 65,608.08
      // × 5% = 3,280.404; ÷ 24 = 136.68; − HoH $5.00 − blindness $4.58 = 127.10
      expect(withhold(year, 3000, 24, { personal: '1', hoh: true, blind: true })).toBe(127.1);
    });
    it('weekly $150 with 1 exemption is below the $154 low-wage threshold → $0', () => {
      expect(withhold(year, 150, 52, { personal: '1' })).toBe(0);
    });
    it('weekly $160 with 0 exemptions (no M-4) → $7.39', () => {
      // FICA 160 × 7.65% = 12.24 (< 38.46 cap); 160 − 12.24 = 147.76; × 52 = 7,683.52; × 5% = 384.176; ÷ 52 = 7.388
      expect(withhold(year, 160, 52, { personal: '0' })).toBe(7.39);
    });
    it('monthly $150,000, 1 exemption: 4% surtax above $1,107,750 → $9,759.47', () => {
      // cap 2,000/12 = 166.67; factor $367; 150,000 − 166.67 − 367 = 149,466.33; × 12 = 1,793,595.96
      // 5% × 1,107,750 = 55,387.50; 9% × 685,845.96 = 61,726.1364; total 117,113.6364 ÷ 12 = 9,759.4697
      expect(withhold(year, 150000, 12, { personal: '1' })).toBe(9759.47);
    });
    it('annual $60,000, personal exemption "2" (age 65+) → $2,630.00', () => {
      // FICA capped at $2,000; factor $1,000 × 2 + $3,400 = $5,400; 60,000 − 2,000 − 5,400 = 52,600 × 5%
      expect(withhold(year, 60000, 1, { personal: '2' })).toBe(2630);
    });
    it('daily pay (260 days) uses the annual figures ÷ 260 → $8.77', () => {
      // FICA 15.30 > cap 2,000/260 = 7.69; factor 4,400/260 = 16.92
      // 200 − 7.69 − 16.92 = 175.39; × 260 = 45,601.40; × 5% = 2,280.07; ÷ 260 = 8.7695
      expect(withhold(year, 200, 260, { personal: '1' })).toBe(8.77);
    });
    it('M-4 line 5 extra $10 is added; full-time student (item D) → only the extra', () => {
      expect(withhold(year, 1000, 52, { personal: '1', extra: 10 })).toBe(53.83);
      expect(withhold(year, 1000, 52, { personal: '1', student: true })).toBe(0);
    });
    it('supplemental flat rate is 5%', () => {
      expect(massachusetts.supplementalRate(year)).toBe(0.05);
    });
  });
}

describe('Massachusetts PFML', () => {
  it('2027: employee 0.46% (0.28% family + 0.18% medical), total 0.88%, capped at $192,300', () => {
    const p = massachusetts.leavePrograms(2027, { employer25: true })[0]!;
    const d = MA_PFML[2027].data;
    expect(d.employee_family_rate + d.employee_medical_rate).toBeCloseTo(0.0046, 10);
    expect(d.family_rate + d.medical_rate).toBeCloseTo(0.0088, 10);
    expect(p.employee_rate).toBe(0.0046);
    expect(p.total_rate).toBe(0.0088);
    expect(p.wage_cap).toBe(192300);
    // 192,300 × 0.46% = 884.58
    expect(leaveAnnual(p, 250000)).toBe(884.58);
  });
  it('2027: fewer than 25 employees → total 0.46%, employee share unchanged', () => {
    const p = massachusetts.leavePrograms(2027, { employer25: false })[0]!;
    expect(p.total_rate).toBe(0.0046);
    expect(p.employee_rate).toBe(0.0046);
    // $2,000 × 0.46% = 9.20
    expect(leaveForPeriod(p, 2000)).toBe(9.2);
  });
  it('2026: employee 0.46% (0.18% family + 0.28% medical), capped at $184,500', () => {
    const d = MA_PFML[2026].data;
    expect(d.employee_family_rate + d.employee_medical_rate).toBeCloseTo(0.0046, 10);
    const p = massachusetts.leavePrograms(2026)[0]!;
    expect(p.total_rate).toBe(0.0088);
    // 184,500 × 0.46% = 848.70
    expect(leaveAnnual(p, 250000)).toBe(848.7);
  });
});
