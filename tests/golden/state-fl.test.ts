/** Golden tests: Florida. No state income tax (Fla. Const. Art. VII s. 5); minimum wage per Art. X s. 24. */
import { describe, expect, it } from 'vitest';
import { florida, FL_DATA } from '../../src/state/fl';

describe('Florida', () => {
  it('2027: withholding $0, no leave programs', () => {
    expect(florida.withholding({ year: 2027, periods: 26, wagesPerPeriod: 5000, inputs: {}, federalStatus: 'single' }).amount).toBe(0);
    expect(florida.leavePrograms(2027)).toEqual([]);
  });
  it('2027: $15.00 all year, tipped $11.98 (15.00 − 3.02), next change Jan 1, 2028', () => {
    const d = FL_DATA[2027].data;
    expect(d.minimum_wage).toBe(15);
    expect(d.tipped_cash_wage).toBe(11.98);
    expect(Math.round((d.minimum_wage - d.max_tip_credit) * 100) / 100).toBe(d.tipped_cash_wage);
    expect(d.minimum_wage_change).toBeNull();
    expect(d.next_change).toBe('2028-01-01');
  });
  it('2026: $14.00 / $10.98 until Sept 29, then $15.00 / $11.98 from Sept 30', () => {
    const d = FL_DATA[2026].data;
    expect(d.minimum_wage).toBe(14);
    expect(d.tipped_cash_wage).toBe(10.98);
    expect(d.minimum_wage_change).toEqual({ effective: '2026-09-30', minimum_wage: 15, tipped_cash_wage: 11.98 });
  });
});
