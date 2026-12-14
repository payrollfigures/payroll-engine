/**
 * Golden tests shared by the no-income-tax states without employee payroll premiums
 * (Texas, Florida, Tennessee, Nevada). Kept apart from states.test.ts, which is covered by a
 * signed review manifest.
 * Federal figures for $60,000 single biweekly 2027 are the hand-worked values in paycheck.test.ts:
 * FIT $190.46, Social Security $143.08, Medicare $33.46 on gross $2,307.69.
 */
import { describe, expect, it } from 'vitest';
import { calculatePaycheck, getStateModule, PAY_RULES, STATE_MODULES, TAX_YEARS } from '../../src';

const single = { form: '2020' as const, filingStatus: 'single' as const, step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 };
const CODES = ['TX', 'FL', 'TN', 'NV'] as const;

describe.each(CODES)('%s: no state income tax, no state payroll premiums', (code) => {
  const mod = getStateModule(code)!;
  it('is registered, with no withholding form and both tax years', () => {
    expect(STATE_MODULES[code]).toBe(mod);
    expect(mod.hasIncomeTax).toBe(false);
    expect(mod.formName).toBe('None');
    expect(mod.years).toEqual([2027, 2026]);
    expect(mod.inputs(2027)).toEqual([]);
    expect(mod.localTaxes).toBeUndefined();
  });
  for (const year of TAX_YEARS) {
    it(`${year}: withholding is $0 at any wage; no supplemental rate; no leave programs`, () => {
      for (const [w, periods] of [[0, 26], [300, 52], [2307.69, 26], [50000, 12], [1_000_000, 1]] as const) {
        expect(mod.withholding({ year, periods, wagesPerPeriod: w, inputs: {}, federalStatus: 'single' }).amount).toBe(0);
      }
      expect(mod.supplementalRate(year)).toBeNull();
      expect(mod.leavePrograms(year, {})).toEqual([]);
      expect(mod.meta(year).every((m) => m.jurisdiction === code && m.tax_year === year)).toBe(true);
    });
  }
  it('2027 $60,000 single biweekly: net = gross − federal income tax − FICA = $1,940.69', () => {
    // 2,307.69 − 190.46 − 143.08 − 33.46 = 1,940.69
    const r = calculatePaycheck({ year: 2027, frequency: 'biweekly', payType: 'salary', salary: 60000, salaryPer: 'year', w4: single, state: { code, inputs: {} } });
    const amt = (k: string) => r.lines.find((l) => l.key === k)?.perPeriod ?? 0;
    expect(r.stateModelled).toBe(true);
    expect(r.gross.perPeriod).toBe(2307.69);
    expect(amt('fit')).toBe(190.46);
    expect(amt('ss')).toBe(143.08);
    expect(amt('medicare')).toBe(33.46);
    expect(amt('state')).toBe(0);
    expect(r.lines.some((l) => l.key.startsWith('leave_') || l.key.startsWith('local_'))).toBe(false);
    expect(r.net.perPeriod).toBe(1940.69);
  });
  it('same take-home as the federal-only calculation, hourly with overtime too', () => {
    const base = { year: 2027 as const, frequency: 'weekly' as const, payType: 'hourly' as const, hourlyRate: 16, hours: 40, overtimeHours: 6, w4: single };
    expect(calculatePaycheck({ ...base, state: { code, inputs: {} } }).net).toEqual(calculatePaycheck(base).net);
  });
  it('pay rules file states that no employee-paid state payroll tax applies', () => {
    const rules = PAY_RULES[code]!;
    expect(rules.meta.jurisdiction).toBe(code);
    expect(rules.data.employee_payroll_taxes).toMatch(/^None\./);
    expect(rules.data.pay_frequency && rules.data.final_pay && rules.data.breaks).toBeTruthy();
  });
});
