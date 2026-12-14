/** Golden tests: Texas. No state income tax; no employee-paid state payroll deduction. */
import { describe, expect, it } from 'vitest';
import { texas, TX_DATA } from '../../src/state/tx';

describe('Texas', () => {
  it('2027: withholding $0 on a $1,000,000 bonus-size paycheck', () => {
    expect(texas.withholding({ year: 2027, periods: 1, wagesPerPeriod: 1_000_000, inputs: {}, federalStatus: 'mfj' }).amount).toBe(0);
    expect(texas.leavePrograms(2027)).toEqual([]);
  });
  it('minimum wage $7.25 (federal by reference), tipped cash wage $2.13 = 7.25 − 5.12, both years', () => {
    for (const y of [2026, 2027] as const) {
      const d = TX_DATA[y].data;
      expect(d.minimum_wage).toBe(7.25);
      expect(d.tipped_cash_wage).toBe(2.13);
      expect(Math.round((d.minimum_wage - d.max_tip_credit) * 100) / 100).toBe(d.tipped_cash_wage);
      expect(d.tipped_employee_monthly_tips).toBe(20);
    }
  });
});
