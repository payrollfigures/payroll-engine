/** PTO accrual projections. Hand-checked figures. */
import { describe, expect, it } from 'vitest';
import { ptoAccrual } from '../../src/tools/pto';

describe('PTO accrual', () => {
  it('1 hour per 30 worked, 40 h a week, biweekly → 69.33 h a year, 2.67 a paycheck', () => {
    // 40 × 52 = 2,080 h ÷ 30 = 69.333; ÷ 26 = 2.6667
    const r = ptoAccrual({ mode: 'perHour', frequency: 'biweekly', earnHours: 1, perHoursWorked: 30, hoursPerWeek: 40 });
    expect(r.perYear).toBeCloseTo(69.3333, 4);
    expect(r.perPeriod).toBeCloseTo(2.6667, 4);
    expect(r.perHourWorked).toBeCloseTo(0.0333, 4);
    expect(r.endBalance).toBeCloseTo(69.3333, 3);
  });
  it('80 hours a year, biweekly → 3.08 h a paycheck, 80 h by year end', () => {
    const r = ptoAccrual({ mode: 'annual', frequency: 'biweekly', annualHours: 80 });
    expect(r.perPeriod).toBeCloseTo(3.0769, 4);
    expect(r.rows).toHaveLength(26);
    expect(r.endBalance).toBeCloseTo(80, 6);
  });
  it('4 h a paycheck biweekly with a 40 h cap → cap reached in period 10, 64 h not earned', () => {
    const r = ptoAccrual({ mode: 'perPeriod', frequency: 'biweekly', hoursPerPeriod: 4, balanceCap: 40 });
    expect(r.perYear).toBe(104);
    expect(r.capReachedIn).toBe(10);
    expect(r.endBalance).toBe(40);
    expect(r.accruedTotal).toBe(40);
    expect(r.lostToCap).toBe(64);
  });
  it('120 h a year, 40 used, 40 h carryover limit → 80 h left, 40 carried, 40 forfeited, worth $2,000 at $25', () => {
    const r = ptoAccrual({ mode: 'annual', frequency: 'semimonthly', annualHours: 120, usedPerYear: 40, carryoverLimit: 40, hourlyRate: 25 });
    expect(r.endBalance).toBeCloseTo(80, 6);
    expect(r.carriedOver).toBe(40);
    expect(r.forfeited).toBeCloseTo(40, 6);
    expect(r.endBalanceValue).toBe(2000);
  });
  it('planned use larger than accrual leaves a shortfall', () => {
    // 1 h a week earned, 2 h a week planned: 1 h used each week, 52 h short
    const r = ptoAccrual({ mode: 'perPeriod', frequency: 'weekly', hoursPerPeriod: 1, usedPerYear: 104 });
    expect(r.usedTotal).toBe(52);
    expect(r.shortfall).toBe(52);
    expect(r.endBalance).toBe(0);
  });
  it('starting balance counts toward the cap', () => {
    const r = ptoAccrual({ mode: 'perPeriod', frequency: 'monthly', hoursPerPeriod: 8, startingBalance: 30, balanceCap: 40 });
    expect(r.rows[0]!.balance).toBe(38);
    expect(r.rows[1]!.balance).toBe(40);
    expect(r.capReachedIn).toBe(2);
  });
});
