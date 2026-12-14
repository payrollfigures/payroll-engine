/** Shift differential: differential pay and its effect on the overtime rate. Hand-checked figures. */
import { describe, expect, it } from 'vitest';
import { differentialEmployerCost, shiftDifferential } from '../../src/tools/shift-differential';

describe('shift differential', () => {
  it('$20 + $2 flat on all 40 hours → $80 differential, $880, no overtime', () => {
    const r = shiftDifferential({ baseRate: 20, type: 'flat', amount: 2, totalHours: 40, differentialHours: 40 });
    expect(r).toMatchObject({ differentialPay: 80, shiftRate: 22, regularRate: 22, overtimeHours: 0, gross: 880 });
  });
  it('$20 + $2 on 16 of 48 hours → regular rate $20.67, gross $1,074.68', () => {
    // 960 + 32 = 992 ÷ 48 = 20.666… → 20.67; premium 8 × ½ × 20.67 = 82.68
    const r = shiftDifferential({ baseRate: 20, type: 'flat', amount: 2, totalHours: 48, differentialHours: 16 });
    expect(r.regularRate).toBe(20.67);
    expect(r.overtimePremium).toBe(82.68);
    expect(r.gross).toBe(1074.68);
    expect(r.grossIgnoringDifferential).toBe(1072);
    expect(r.overtimeOnDifferential).toBe(2.68);
    expect(r.weeklyCostOfDifferential).toBe(34.68);
  });
  it('10% on a $25 base, 45 hours all on nights → $27.50 regular rate, $41.25 overtime rate', () => {
    const r = shiftDifferential({ baseRate: 25, type: 'percent', amount: 0.1, totalHours: 45, differentialHours: 45 });
    expect(r.differentialPerHour).toBe(2.5);
    expect(r.differentialPay).toBe(112.5);
    expect(r.regularRate).toBe(27.5);
    expect(r.overtimeRate).toBe(41.25);
    expect(r.gross).toBe(1306.25);
  });
  it('differential hours are capped at hours worked', () => {
    const r = shiftDifferential({ baseRate: 20, type: 'flat', amount: 1, totalHours: 30, differentialHours: 50 });
    expect(r.differentialHours).toBe(30);
    expect(r.differentialPay).toBe(30);
  });
  it('employer cost: $34.68 a week for 52 weeks + 7.65% employer FICA', () => {
    // 1,803.36 wages; SS 111.81 + Medicare 26.15 = 137.96; 1,941.32 each; × 3
    const c = differentialEmployerCost({ weeklyCost: 34.68, weeks: 52, employerSocialSecurityRate: 0.062, employerMedicareRate: 0.0145, employees: 3 });
    expect(c).toEqual({ wagesPerEmployee: 1803.36, employerFicaPerEmployee: 137.96, totalPerEmployee: 1941.32, total: 5823.96 });
  });
});
