/**
 * Golden tests: federal withholding, tax year 2026 (Pub 15-T (2026), Rev. Proc. 2025-32).
 * Reviewer sign-off: Shannon Rigali, CPA, 13 Dec 2026.
 */
import { describe, expect, it } from 'vitest';
import { federalData, worksheet1A, tableFromBrackets, ficaAnnual, ficaData } from '../../src';

const fed = federalData(2026).data;
const w4 = { form: '2020' as const, step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 };

describe('Pub 15-T (2026) Worksheet 1A', () => {
  it('$60,000 single, biweekly → $193.08', () => {
    // 51,400 → 1,240 + 12% × (51,400 − 19,900) = 5,020; ÷ 26
    expect(worksheet1A(fed, { ...w4, filingStatus: 'single' }, 60000 / 26, 26).withholding).toBe(193.08);
  });
  it('$85,000 MFJ, biweekly: 72,100 → 2,480 + 12% × 28,000 = 5,840 ÷ 26 = $224.62', () => {
    expect(worksheet1A(fed, { ...w4, filingStatus: 'mfj' }, 85000 / 26, 26).withholding).toBe(224.62);
  });
  it('$52,000 HoH, weekly → 43,400 → 1,770 + 12% × 10,150 = 2,988 ÷ 52 = $57.46', () => {
    expect(worksheet1A(fed, { ...w4, filingStatus: 'hoh' }, 1000, 52).withholding).toBe(57.46);
  });
  it('single with Step 2 checked, monthly $5,000: 60,000 → 2,900 + 22% × 26,750 = 8,785 ÷ 12 = $732.08', () => {
    expect(worksheet1A(fed, { ...w4, filingStatus: 'single', step2: true }, 5000, 12).withholding).toBe(732.08);
  });
  it('pre-2020 single, 1 allowance, weekly $800 → 41,600 − 4,300 = 37,300 → 1,240 + 12% × 17,400 = 3,328 ÷ 52 = $64.00', () => {
    expect(worksheet1A(fed, { form: 'pre2020', married: false, allowances: 1, extra: 0 }, 800, 52).withholding).toBe(64);
  });
  for (const status of ['single', 'mfj', 'hoh'] as const) {
    it(`${status}: standard schedule reconciles with Rev. Proc. 2025-32`, () => {
      const offset = fed.standard_deduction[status] - (status === 'mfj' ? 12900 : 8600);
      const derived = tableFromBrackets(fed.brackets[status], offset);
      expect(fed.percentage_method_annual.standard[status].slice(1).map((r) => [r.over, r.base, r.rate])).toEqual(derived.map((r) => [r.over, r.base, r.rate]));
    });
  }
  it('2026 Social Security maximum is $11,439 (SSA)', () => {
    expect(ficaAnnual(ficaData(2026).data, 300000).socialSecurity).toBe(11439);
  });
});
