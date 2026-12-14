/** Overtime calculator: hours split and pay on the FLSA regular rate. Hand-checked figures. */
import { describe, expect, it } from 'vitest';
import { calculateTimecard, FLSA_OVERTIME } from '../../src';
import { overtimePay, splitDailyHours, splitManualHours, splitWeeklyHours } from '../../src/tools/overtime';

describe('splitting hours', () => {
  it('46 hours in a week → 40 regular + 6 overtime', () => {
    const s = splitWeeklyHours(46);
    expect(s).toMatchObject({ total: 46, regular: 40, overtime: 6, doubleTime: 0, flsaOvertime: 6 });
  });
  it('California: 10, 8, 8, 8, 13 → 40 regular, 6 OT, 1 DT; 7 FLSA hours', () => {
    // Day 1: 2 OT. Day 5: 8 regular, 4 OT (8–12), 1 DT (over 12).
    const s = splitDailyHours([10, 8, 8, 8, 13], 'CA');
    expect(s).toMatchObject({ total: 47, regular: 40, overtime: 6, doubleTime: 1, flsaOvertime: 7 });
  });
  it('California seventh day: 8×5, 4, then 10 → 12 OT, 2 DT', () => {
    // Day 6: weekly limit reached, all 4 h OT. Day 7: first 8 h at 1.5×, last 2 at 2×.
    const s = splitDailyHours([8, 8, 8, 8, 8, 4, 10], 'CA');
    expect(s).toMatchObject({ total: 54, regular: 40, overtime: 12, doubleTime: 2, flsaOvertime: 14 });
  });
  it('California seventh day after short days: 4 h × 6, then 14 → 8 OT and 6 DT on day 7, nothing over 40', () => {
    expect(splitDailyHours([4, 4, 4, 4, 4, 4, 14], 'CA')).toMatchObject({ total: 38, regular: 24, overtime: 8, doubleTime: 6, flsaOvertime: 0 });
  });
  it('California 7 × 8 h → 40 regular, 16 OT (day 6 weekly, day 7 seventh-day)', () => {
    expect(splitDailyHours([8, 8, 8, 8, 8, 8, 8], 'CA')).toMatchObject({ regular: 40, overtime: 16, doubleTime: 0, flsaOvertime: 16 });
  });
  it('bad input never gives NaN or negative hours', () => {
    expect(splitWeeklyHours(Number.NaN)).toMatchObject({ total: 0, overtime: 0 });
    expect(splitWeeklyHours(-5)).toMatchObject({ total: 0, overtime: 0 });
    expect(overtimePay({ rate: Number.NaN, split: splitWeeklyHours(45), bonus: -10 }).gross).toBe(0);
  });
  it('federal ignores long days: 5 × 10 h → 40 regular, 10 OT', () => {
    expect(splitDailyHours([10, 10, 10, 10, 10], 'federal')).toMatchObject({ regular: 40, overtime: 10, doubleTime: 0 });
  });
  it('Alaska daily overtime only for employers with 4+ staff', () => {
    expect(splitDailyHours([10, 10, 10, 10], 'AK', { akEmployerHas4Plus: false })).toMatchObject({ regular: 40, overtime: 0 });
    expect(splitDailyHours([10, 10, 10, 10], 'AK', { akEmployerHas4Plus: true })).toMatchObject({ regular: 32, overtime: 8, flsaOvertime: 0 });
  });
  it('matches the time card engine day by day (CA)', () => {
    const tc = calculateTimecard({
      rule: 'CA',
      days: [
        { in: '06:00', out: '16:00' },
        { in: '08:00', out: '16:00' },
        { in: '08:00', out: '16:00' },
        { in: '08:00', out: '16:00' },
        { in: '06:00', out: '19:00' },
      ],
    });
    const s = splitDailyHours([10, 8, 8, 8, 13], 'CA');
    expect(s.regular).toBe(tc.regularMinutes / 60);
    expect(s.overtime).toBe(tc.overtimeMinutes / 60);
    expect(s.doubleTime).toBe(tc.doubleTimeMinutes / 60);
  });
  it('hours by type: FLSA hours are the hours over 40, at most the OT entered', () => {
    expect(splitManualHours(40, 5, 2).flsaOvertime).toBe(7);
    expect(splitManualHours(30, 4, 0).flsaOvertime).toBe(0);
  });
});

describe('overtime pay', () => {
  it('$20 an hour, 46 hours → $800 + $180 = $980; FLSA premium $60', () => {
    const p = overtimePay({ rate: 20, split: splitWeeklyHours(46) });
    expect(p).toMatchObject({ regularPay: 800, overtimePay: 180, gross: 980, timeAndAHalfRate: 30, doubleTimeRate: 40, flsaPremium: 60, overtimePremium: 60 });
  });
  it('DOL Fact Sheet #56C Example A: $10, $50 bonus, 43 hours → $11.16 regular rate, $496.74', () => {
    const ex = FLSA_OVERTIME.data.dol_example_a;
    const p = overtimePay({ rate: ex.rate, bonus: ex.bonus, split: splitWeeklyHours(ex.hours) });
    expect(p.regularRate).toBe(ex.regular_rate);
    expect(p.gross).toBe(ex.total);
    expect(p.flsaPremium).toBe(ex.overtime_due);
    // 400 regular + 45 overtime at 1.5 × base + 50 bonus + 1.74 overtime on the bonus
    expect(p.overtimeOnExtras).toBe(1.74);
  });
  it('CA week at $20: 40 reg, 6 OT, 1 DT → $1,020; FLSA premium $70 on 7 hours', () => {
    const p = overtimePay({ rate: 20, split: splitDailyHours([10, 8, 8, 8, 13], 'CA') });
    expect(p).toMatchObject({ regularPay: 800, overtimePay: 180, doubleTimePay: 40, gross: 1020, overtimePremium: 80, flsaPremium: 70 });
  });
  it('$18.25 an hour, 45 hours → time and a half rate $27.38, pay $866.88', () => {
    // 40 × 18.25 = 730; 5 × 27.375 = 136.875 → 136.88; total 866.88
    const p = overtimePay({ rate: 18.25, split: splitWeeklyHours(45) });
    expect(p.regularPay).toBe(730);
    expect(p.overtimePay).toBe(136.88);
    expect(p.gross).toBe(866.88);
    expect(p.timeAndAHalfRate).toBe(27.38);
  });
  it('bonus in a California week with double time: regular rate $22.13 lifts both premiums', () => {
    // 47 h × $20 = 940 + 100 = 1,040 ÷ 47 = 22.1277 → 22.13; 6 × 11.065 = 66.39; 1 × 22.13; gross 1,128.52
    const p = overtimePay({ rate: 20, bonus: 100, split: splitDailyHours([10, 8, 8, 8, 13], 'CA') });
    expect(p.regularRate).toBe(22.13);
    expect(p.gross).toBe(1128.52);
    expect(p.flsaPremium).toBe(77.46);
  });
  it('no hours → zero pay, regular rate = base rate', () => {
    const p = overtimePay({ rate: 15, split: splitWeeklyHours(0) });
    expect(p.gross).toBe(0);
    expect(p.regularRate).toBe(15);
  });
});
