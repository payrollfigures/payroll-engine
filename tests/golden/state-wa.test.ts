/**
 * Golden tests: Washington. No state income tax; Paid Family & Medical Leave (ESD) and the
 * WA Cares Fund are the only state payroll deductions.
 * 2027 PFML: 1.2% total, employees pay 70.7% (ESD release, Oct 16, 2026) → 0.8484%; cap $192,300.
 * 2026 PFML: 1.13% total, employees pay 71.43% (ESD release, Oct 29, 2025) → 0.807159%; cap $184,500.
 * WA Cares: 0.58% of gross wages, no cap (wacaresfund.wa.gov/employers).
 */
import { describe, expect, it } from 'vitest';
import { washington, WA_DATA, WA_PFML } from '../../src/state/wa';
import { leaveAnnual, leaveForPeriod } from '../../src/leave';

describe('Washington 2027', () => {
  it('no state income tax: withholding is $0 at any wage', () => {
    for (const w of [500, 5000, 100000]) {
      expect(washington.withholding({ year: 2027, periods: 26, wagesPerPeriod: w, inputs: {}, federalStatus: 'single' }).amount).toBe(0);
    }
    expect(washington.supplementalRate(2027)).toBeNull();
  });
  it('PFML employee rate = 1.2% × 70.7% = 0.8484%', () => {
    const d = WA_PFML[2027].data;
    expect(d.total_rate * d.employee_share).toBeCloseTo(d.employee_rate, 12);
    expect(d.employee_rate).toBe(0.008484);
  });
  it('biweekly $2,000: PFML $16.97, WA Cares $11.60', () => {
    // 2,000 × 0.8484% = 16.968; 2,000 × 0.58% = 11.60
    const [pfml, cares] = washington.leavePrograms(2027, {});
    expect(leaveForPeriod(pfml!, 2000)).toBe(16.97);
    expect(leaveForPeriod(cares!, 2000)).toBe(11.6);
  });
  it('$250,000 a year: PFML stops at the $192,300 cap ($1,631.47); WA Cares has no cap ($1,450.00)', () => {
    // 192,300 × 0.8484% = 1,631.4732; 250,000 × 0.58% = 1,450
    const [pfml, cares] = washington.leavePrograms(2027, {});
    expect(pfml!.wage_cap).toBe(192300);
    expect(leaveAnnual(pfml!, 250000)).toBe(1631.47);
    expect(cares!.wage_cap).toBeNull();
    expect(leaveAnnual(cares!, 250000)).toBe(1450);
  });
  it('approved WA Cares exemption → WA Cares $0, PFML unchanged', () => {
    const [pfml, cares] = washington.leavePrograms(2027, { wacaresExempt: true });
    expect(leaveForPeriod(cares!, 2000)).toBe(0);
    expect(leaveForPeriod(pfml!, 2000)).toBe(16.97);
  });
  it('minimum wage $17.73; Seattle $22.14', () => {
    expect(WA_DATA[2027].data.minimum_wage).toBe(17.73);
    expect(WA_DATA[2027].data.seattle_minimum_wage).toBe(22.14);
  });
});

describe('Washington 2026', () => {
  it('no state income tax: withholding is $0', () => {
    expect(washington.withholding({ year: 2026, periods: 52, wagesPerPeriod: 1500, inputs: {}, federalStatus: 'single' }).amount).toBe(0);
  });
  it('PFML employee rate = 1.13% × 71.43% = 0.807159%', () => {
    const d = WA_PFML[2026].data;
    expect(d.total_rate * d.employee_share).toBeCloseTo(d.employee_rate, 12);
  });
  it('biweekly $2,000: PFML $16.14, WA Cares $11.60', () => {
    // 2,000 × 0.807159% = 16.14318; 2,000 × 0.58% = 11.60
    const [pfml, cares] = washington.leavePrograms(2026, {});
    expect(leaveForPeriod(pfml!, 2000)).toBe(16.14);
    expect(leaveForPeriod(cares!, 2000)).toBe(11.6);
  });
  it('$250,000 a year: PFML capped at $184,500 → $1,489.21', () => {
    // 184,500 × 0.807159% = 1,489.208355
    const [pfml] = washington.leavePrograms(2026, {});
    expect(leaveAnnual(pfml!, 250000)).toBe(1489.21);
  });
  it('approved WA Cares exemption (string "true" from a form) → $0', () => {
    const [, cares] = washington.leavePrograms(2026, { wacaresExempt: 'true' });
    expect(leaveAnnual(cares!, 60000)).toBe(0);
  });
  it('minimum wage $17.13; Seattle $21.30', () => {
    expect(WA_DATA[2026].data.minimum_wage).toBe(17.13);
    expect(WA_DATA[2026].data.seattle_minimum_wage).toBe(21.3);
  });
});
