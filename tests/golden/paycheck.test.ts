/**
 * Golden tests: full gross-to-net paychecks, and the hard rule that the tips/overtime
 * deduction never lowers withholding unless the W-4 toggle is on.
 */
import { describe, expect, it } from 'vitest';
import { calculatePaycheck, type PaycheckInput } from '../../src';

const single = { form: '2020' as const, filingStatus: 'single' as const, step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 };
const line = (r: ReturnType<typeof calculatePaycheck>, key: string) => r.lines.find((l) => l.key === key);

describe('gross to net', () => {
  it('$60,000 salary, single, biweekly, California 2027', () => {
    const r = calculatePaycheck({
      year: 2027, frequency: 'biweekly', payType: 'salary', salary: 60000, salaryPer: 'year', w4: single,
      state: { code: 'CA', inputs: { status: 'single', allowances: 1 } },
    });
    expect(r.gross.perPeriod).toBe(2307.69);
    expect(line(r, 'fit')!.perPeriod).toBe(190.46);
    expect(line(r, 'ss')!.perPeriod).toBe(143.08);
    expect(line(r, 'medicare')!.perPeriod).toBe(33.46);
    expect(line(r, 'state')!.perPeriod).toBe(66.55);
    expect(line(r, 'leave_CA SDI')!.perPeriod).toBe(32.31);
    expect(r.net.perPeriod).toBe(1841.83);
    expect(line(r, 'leave_CA SDI')!.annual).toBe(840);
  });

  it('401(k) lowers income-tax wages but not Social Security and Medicare', () => {
    const base: PaycheckInput = { year: 2027, frequency: 'biweekly', payType: 'salary', salary: 60000, w4: single };
    const a = calculatePaycheck(base);
    const b = calculatePaycheck({ ...base, pretax: { retirement: 200 } });
    expect(line(b, 'ss')!.perPeriod).toBe(line(a, 'ss')!.perPeriod);
    expect(line(b, 'fit')!.perPeriod).toBeLessThan(line(a, 'fit')!.perPeriod);
  });

  it('California taxes HSA contributions; Illinois does not', () => {
    const mk = (code: string, hsa: number) =>
      calculatePaycheck({ year: 2027, frequency: 'biweekly', payType: 'salary', salary: 60000, w4: single, pretax: { hsa }, state: { code, inputs: {} } });
    expect(line(mk('CA', 100), 'state')!.perPeriod).toBe(line(mk('CA', 0), 'state')!.perPeriod);
    expect(line(mk('IL', 100), 'state')!.perPeriod).toBeLessThan(line(mk('IL', 0), 'state')!.perPeriod);
  });

  it('unmodelled state shows federal only, with a notice', () => {
    const r = calculatePaycheck({ year: 2027, frequency: 'biweekly', payType: 'salary', salary: 60000, w4: single, state: { code: 'OH', inputs: {} } });
    expect(r.stateModelled).toBe(false);
    expect(r.notes.join(' ')).toMatch(/not included/);
  });

  it('Social Security stops at the 2027 wage base over the year', () => {
    const r = calculatePaycheck({ year: 2027, frequency: 'monthly', payType: 'salary', salary: 300000, w4: single });
    expect(line(r, 'ss')!.annual).toBe(11922.6);
    expect(line(r, 'addl_medicare')!.annual).toBe(900);
  });

  it('aggregate and flat bonus methods', () => {
    const base: PaycheckInput = { year: 2027, frequency: 'biweekly', payType: 'salary', salary: 60000, w4: single };
    const flat = calculatePaycheck({ ...base, supplemental: { amount: 5000, method: 'flat' } });
    expect(line(flat, 'fit')!.perPeriod).toBe(190.46 + 1100);
    const agg = calculatePaycheck({ ...base, supplemental: { amount: 5000, method: 'aggregate' } });
    expect(line(agg, 'fit')!.perPeriod).toBeGreaterThan(190.46);
  });
});

describe('no tax on overtime/tips never lowers withholding by default', () => {
  const hourly: PaycheckInput = {
    year: 2027, frequency: 'weekly', payType: 'hourly', hourlyRate: 25, hours: 40, overtimeHours: 10, overtimeMultiplier: 1.5, tips: 0, w4: single,
  };
  it('default: withholding equals the plain Worksheet 1A result', () => {
    const off = calculatePaycheck(hourly);
    const noObbba = calculatePaycheck({ ...hourly, obbba: { onW4: false } });
    expect(line(off, 'fit')!.perPeriod).toBe(line(noObbba, 'fit')!.perPeriod);
    // 1,375/week → 71,500 − 8,600 = 62,900 → 5,987 + 22% × 2,875 = 6,619.50 ÷ 52 = 127.30
    expect(line(off, 'fit')!.perPeriod).toBe(127.3);
    // Premium = 10 h × $12.50 × 52 = $6,500, under the cap.
    expect(off.obbba!.overtimeDeduction).toBe(6500);
  });
  it('W-4 toggle on: Step 4(b) includes the deduction and withholding drops', () => {
    const on = calculatePaycheck({ ...hourly, obbba: { onW4: true } });
    // 71,500 − 6,500 − 8,600 = 56,400 → 1,280 + 12% × 35,600 = 5,552 ÷ 52 = 106.77
    expect(line(on, 'fit')!.perPeriod).toBe(106.77);
  });
  it('Social Security and Medicare are unchanged either way', () => {
    const off = calculatePaycheck(hourly);
    const on = calculatePaycheck({ ...hourly, obbba: { onW4: true } });
    expect(line(on, 'ss')!.perPeriod).toBe(line(off, 'ss')!.perPeriod);
    expect(line(on, 'medicare')!.perPeriod).toBe(line(off, 'medicare')!.perPeriod);
  });
  it('double time is not counted toward the overtime premium', () => {
    const r = calculatePaycheck({ ...hourly, overtimeHours: 0, doubleTimeHours: 5 });
    expect(r.obbba).toBeNull();
  });
});
