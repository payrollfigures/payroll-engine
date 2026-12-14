/**
 * Golden tests: Nevada. No state income tax; MBT and unemployment are employer taxes.
 * Minimum wage $12.00 (Labor Commissioner bulletins, July 1, 2025 and July 1, 2026); daily overtime
 * for employees paid under 1.5 × $12.00 = $18.00 an hour (2026 daily overtime bulletin).
 */
import { describe, expect, it } from 'vitest';
import { nevada, NV_DATA } from '../../src/state/nv';
import { OVERTIME_RULES } from '../../src';

describe('Nevada', () => {
  it('withholding $0 and no leave programs, both years', () => {
    for (const y of [2026, 2027] as const) {
      expect(nevada.withholding({ year: y, periods: 26, wagesPerPeriod: 3000, inputs: {}, federalStatus: 'single' }).amount).toBe(0);
      expect(nevada.leavePrograms(y)).toEqual([]);
    }
  });
  it('minimum wage $12.00, no tip credit; daily overtime threshold = 1.5 × minimum wage = $18.00', () => {
    for (const y of [2026, 2027] as const) {
      const d = NV_DATA[y].data;
      expect(d.minimum_wage).toBe(12);
      expect(d.tip_credit_allowed).toBe(false);
      expect(d.daily_overtime_rate_below).toBe(d.minimum_wage * 1.5);
    }
  });
  it('daily overtime hours agree with the overtime-rules file used by the time card calculator', () => {
    expect(NV_DATA[2027].data.daily_overtime_after_hours).toBe(OVERTIME_RULES.NV.data.daily_overtime_after_hours);
  });
});
