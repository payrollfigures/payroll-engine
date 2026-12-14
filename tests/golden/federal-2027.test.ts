/**
 * Golden tests: federal income tax withholding, tax year 2027.
 * Source: IRS Pub 15-T (2027), Worksheet 1A and the annual percentage-method tables.
 * Expected values are worked by hand from the published table rows (arithmetic shown).
 * Reviewer sign-off: Shannon Rigali, CPA, 13 Dec 2026.
 */
import { describe, expect, it } from 'vitest';
import { federalData, worksheet1A, supplementalFlat, tableFromBrackets, annualIncomeTax } from '../../src';

const fed = federalData(2027).data;

describe('Pub 15-T (2027) Worksheet 1A', () => {
  it('$60,000 single, biweekly, standard W-4 → $190.46', () => {
    // 1i = 60,000 − 8,600 = 51,400; table: 1,280 + 12% × (51,400 − 20,800) = 4,952; ÷ 26
    const r = worksheet1A(fed, { form: '2020', filingStatus: 'single', step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 }, 60000 / 26, 26);
    expect(r.adjustedAnnualWage).toBeCloseTo(51400, 6);
    expect(r.tentativeAnnual).toBeCloseTo(4952, 6);
    expect(r.withholding).toBe(190.46);
  });

  it('$120,000 MFJ, monthly, $4,000 Step 3 credits → $492.00', () => {
    // 1i = 120,000 − 12,900 = 107,100; 2,560 + 12% × 61,200 = 9,904; 9,904/12 − 4,000/12 = 492.00
    const r = worksheet1A(fed, { form: '2020', filingStatus: 'mfj', step2: false, step3: 4000, step4a: 0, step4b: 0, step4c: 0 }, 10000, 12);
    expect(r.withholding).toBe(492);
  });

  it('HoH with Step 2 checked, weekly $1,500 → $211.02', () => {
    // 1i = 78,000 (no line 1g); 8,336 + 24% × (78,000 − 67,013) = 10,972.88; ÷ 52
    const r = worksheet1A(fed, { form: '2020', filingStatus: 'hoh', step2: true, step3: 0, step4a: 0, step4b: 0, step4c: 0 }, 1500, 52);
    expect(r.withholding).toBe(211.02);
  });

  it('Pre-2020 W-4, married, 3 allowances, semimonthly $4,000 → $292.67', () => {
    // 96,000 − 3 × 4,300 = 83,100; MFJ standard: 2,560 + 12% × 37,200 = 7,024; ÷ 24
    const r = worksheet1A(fed, { form: 'pre2020', married: true, allowances: 3, extra: 0 }, 4000, 24);
    expect(r.withholding).toBe(292.67);
  });

  it('pre-2020 path equals the computational bridge', () => {
    const pre = worksheet1A(fed, { form: 'pre2020', married: false, allowances: 2, extra: 10 }, 2500, 26);
    const bridge = worksheet1A(fed, { form: '2020', filingStatus: 'single', step2: false, step3: 0, step4a: 8600, step4b: 2 * 4300, step4c: 10 }, 2500, 26);
    expect(pre.withholding).toBe(bridge.withholding);
  });

  it('Step 4(a), 4(b) and 4(c), single, biweekly $3,000 → $376.90', () => {
    // 1e = 78,000 + 10,000; 1h = 5,000 + 8,600; 1i = 74,400; 5,987 + 22% × 14,375 = 9,149.50; ÷ 26 = 351.90 + 25
    const r = worksheet1A(fed, { form: '2020', filingStatus: 'single', step2: false, step3: 0, step4a: 10000, step4b: 5000, step4c: 25 }, 3000, 26);
    expect(r.withholding).toBe(376.9);
  });

  it('exempt employee → $0', () => {
    const r = worksheet1A(fed, { form: '2020', filingStatus: 'single', step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0, exempt: true }, 5000, 26);
    expect(r.withholding).toBe(0);
  });
});

describe('Pub 15-T (2027) tables reconcile with Rev. Proc. 2026-35', () => {
  for (const status of ['single', 'mfj', 'hoh'] as const) {
    it(`${status}: standard schedule = brackets shifted by (standard deduction − line 1g)`, () => {
      const offset = fed.standard_deduction[status] - (status === 'mfj' ? fed.worksheet_1a.line_1g.mfj : fed.worksheet_1a.line_1g.other);
      const derived = tableFromBrackets(fed.brackets[status], offset);
      const published = fed.percentage_method_annual.standard[status].slice(1); // drop the 0% row
      expect(published.map((r) => [r.over, r.base, r.rate])).toEqual(derived.map((r) => [r.over, r.base, r.rate]));
    });
    it(`${status}: Step 2 schedule = half brackets and half standard deduction (IRS rounds to whole dollars)`, () => {
      const half = tableFromBrackets(fed.brackets[status].map((b) => ({ over: b.over / 2, rate: b.rate })), fed.standard_deduction[status] / 2);
      const published = fed.percentage_method_annual.step2_checkbox[status].slice(1);
      published.forEach((row, i) => {
        expect(Math.abs(row.over - half[i]!.over)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(row.base - half[i]!.base)).toBeLessThanOrEqual(0.01);
        expect(row.rate).toBe(half[i]!.rate);
      });
    });
  }
  it('each tentative amount = previous amount + rate × bracket width', () => {
    // Standard schedules: exact. Step 2 schedules: thresholds are rounded to whole dollars
    // (e.g. 34,312.50 → 34,313), so the base may differ by up to rate × $0.50.
    const check = (sched: typeof fed.percentage_method_annual.standard, tol: number) => {
      for (const rows of Object.values(sched)) {
        for (let i = 2; i < rows.length; i++) {
          const prev = rows[i - 1]!;
          expect(Math.abs(rows[i]!.base - (prev.base + prev.rate * (rows[i]!.over - prev.over)))).toBeLessThanOrEqual(tol);
        }
      }
    };
    check(fed.percentage_method_annual.standard, 0.01);
    check(fed.percentage_method_annual.step2_checkbox, 0.37 * 0.5 + 0.01);
  });
});

describe('2027 annual tax and supplemental wages', () => {
  it('single taxable $43,400 → $4,952 (Rev. Proc. 2026-35 Table 3)', () => {
    expect(annualIncomeTax(fed, 'single', 43400)).toBe(4952);
  });
  it('MFJ taxable $500,000 → $84,714 + 32% × 83,350 = $111,386', () => {
    expect(annualIncomeTax(fed, 'mfj', 500000)).toBe(111386);
  });
  it('flat 22% supplemental: $10,000 bonus → $2,200', () => {
    expect(supplementalFlat(fed, 10000)).toBe(2200);
  });
  it('supplemental over $1M: 37% on the excess', () => {
    expect(supplementalFlat(fed, 1500000)).toBe(220000 + 185000);
    expect(supplementalFlat(fed, 100000, 950000)).toBe(50000 * 0.22 + 50000 * 0.37);
  });
});
