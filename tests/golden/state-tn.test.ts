/** Golden tests: Tennessee. No state income tax on wages; no state minimum wage law. */
import { describe, expect, it } from 'vitest';
import { tennessee, TN_DATA } from '../../src/state/tn';

describe('Tennessee', () => {
  it('2027 and 2026: withholding $0, no leave programs', () => {
    for (const y of [2026, 2027] as const) {
      expect(tennessee.withholding({ year: y, periods: 24, wagesPerPeriod: 4000, inputs: {}, federalStatus: 'hoh' }).amount).toBe(0);
      expect(tennessee.leavePrograms(y)).toEqual([]);
    }
  });
  it('federal minimum wage $7.25 and tipped cash wage $2.13 apply', () => {
    for (const y of [2026, 2027] as const) {
      expect(TN_DATA[y].data.minimum_wage).toBe(7.25);
      expect(TN_DATA[y].data.tipped_cash_wage).toBe(2.13);
    }
  });
});
