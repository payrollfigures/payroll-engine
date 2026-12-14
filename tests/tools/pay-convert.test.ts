import { describe, expect, it } from 'vitest';
import { amountGrid, annualHours, federalTakeHome, hourlyToSalary, salaryToHourly } from '../../src/tools/pay-convert';

const r2 = (n: number) => Math.round(n * 100) / 100;

describe('salaryToHourly', () => {
  it('$60,000 at 40 hours × 52 weeks = 2,080 hours', () => {
    const b = salaryToHourly(60000);
    expect(b.hours).toBe(2080);
    expect(r2(b.hourly)).toBe(28.85); // 60,000 ÷ 2,080 = 28.846…
    expect(r2(b.monthly)).toBe(5000);
    expect(r2(b.biweekly)).toBe(2307.69);
    expect(r2(b.weekly)).toBe(1153.85);
    expect(r2(b.daily)).toBe(230.77); // 28.846… × 8
    expect(r2(b.weekWorked)).toBe(r2(b.weekly));
  });

  it('$52,000 with 50 paid weeks: $26/hour, weekly figure is a 52-week average', () => {
    const b = salaryToHourly(52000, { hoursPerWeek: 40, weeksPerYear: 50 });
    expect(b.hours).toBe(2000);
    expect(b.hourly).toBe(26);
    expect(b.weekWorked).toBe(1040);
    expect(b.weekly).toBe(1000);
  });

  it('37.5-hour week: $45,000 → $23.08', () => {
    const b = salaryToHourly(45000, { hoursPerWeek: 37.5, weeksPerYear: 52 });
    expect(annualHours({ hoursPerWeek: 37.5, weeksPerYear: 52 })).toBe(1950);
    expect(r2(b.hourly)).toBe(23.08); // 45,000 ÷ 1,950 = 23.0769…
  });

  it('zero hours gives zero, not Infinity', () => {
    const b = salaryToHourly(50000, { hoursPerWeek: 0, weeksPerYear: 52 });
    expect(b.hourly).toBe(0);
    expect(b.daily).toBe(0);
  });
});

describe('hourlyToSalary', () => {
  it('$25/hour full time = $52,000 a year', () => {
    const b = hourlyToSalary({ hourlyRate: 25, hoursPerWeek: 40, weeksPerYear: 52 });
    expect(b.annual).toBe(52000);
    expect(r2(b.monthly)).toBe(4333.33);
    expect(b.biweekly).toBe(2000);
    expect(b.weekly).toBe(1000);
    expect(b.daily).toBe(200);
  });

  it('$20/hour with 5 overtime hours a week at 1.5×', () => {
    const b = hourlyToSalary({ hourlyRate: 20, hoursPerWeek: 40, weeksPerYear: 52, overtimeHoursPerWeek: 5 });
    expect(b.overtimeRate).toBe(30);
    expect(b.weekWorked).toBe(950); // 800 + 5 × 30
    expect(b.straightAnnual).toBe(41600);
    expect(b.overtimeAnnual).toBe(7800);
    expect(b.annual).toBe(49400);
  });

  it('part time: $18/hour × 25 hours × 52 weeks = $23,400', () => {
    const b = hourlyToSalary({ hourlyRate: 18, hoursPerWeek: 25, weeksPerYear: 52 });
    expect(b.annual).toBe(23400);
    expect(b.daily).toBe(90); // 18 × 5 hours
  });

  it('unpaid weeks: $30/hour × 40 × 48 weeks = $57,600', () => {
    const b = hourlyToSalary({ hourlyRate: 30, hoursPerWeek: 40, weeksPerYear: 48 });
    expect(b.annual).toBe(57600);
    expect(b.weekWorked).toBe(1200);
    expect(r2(b.weekly)).toBe(1107.69);
  });
});

describe('federalTakeHome (2027, single, biweekly, federal + FICA only)', () => {
  it('$60,000: Worksheet 1A withholding plus 7.65% FICA', () => {
    // Adjusted wage 60,000 − 8,600 = 51,400 → 1,280 + 12% × (51,400 − 20,800) = 4,952 → 190.46 a paycheck.
    const t = federalTakeHome(60000);
    expect(t.federalIncomeTaxAnnual).toBe(4951.96);
    expect(t.ficaAnnual).toBe(4590);
    expect(t.netAnnual).toBe(50458.04);
    expect(t.netPerPeriod).toBe(1940.69);
  });

  it('$30,000: just into the 12% withholding bracket', () => {
    // Adjusted 21,400 → 1,280 + 12% × 600 = 1,352 → 52.00 a paycheck.
    const t = federalTakeHome(30000);
    expect(t.federalIncomeTaxAnnual).toBe(1352);
    expect(t.ficaAnnual).toBe(2295);
    expect(t.netAnnual).toBe(26353);
  });
});

describe('page figures (2027, single, biweekly)', () => {
  it('$25, $30 and $35 an hour FAQ answers', () => {
    // 52,000: adjusted 43,400 → 1,280 + 12% × 22,600 = 3,992 → 153.54 a paycheck; FICA 153.00.
    const r25 = hourlyToSalary({ hourlyRate: 25, hoursPerWeek: 40, weeksPerYear: 52 });
    expect(r25.annual).toBe(52000);
    expect(federalTakeHome(r25.annual).netPerPeriod).toBe(1693.46);
    // 62,400: adjusted 53,800 → 1,280 + 12% × 33,000 = 5,240 → 201.54 a paycheck.
    expect(federalTakeHome(hourlyToSalary({ hourlyRate: 30, hoursPerWeek: 40, weeksPerYear: 52 }).annual).netPerPeriod).toBe(2014.86);
    expect(hourlyToSalary({ hourlyRate: 35, hoursPerWeek: 40, weeksPerYear: 52 }).annual).toBe(72800);
  });

  it('$150,000: top of the salary grid, 24% withholding bracket', () => {
    // Adjusted 141,400 → 18,549 + 24% × 24,275 = 24,375 → 937.50 a paycheck.
    const t = federalTakeHome(150000);
    expect(t.federalIncomeTaxAnnual).toBe(24375);
    expect(t.ficaAnnual).toBe(11475);
    expect(t.netPerPeriod).toBe(4390.39);
  });

  it('$22 an hour, 5 overtime hours, 50 paid weeks (worked example)', () => {
    const b = hourlyToSalary({ hourlyRate: 22, hoursPerWeek: 40, weeksPerYear: 50, overtimeHoursPerWeek: 5 });
    expect(b.overtimeRate).toBe(33);
    expect(b.straightAnnual).toBe(44000);
    expect(b.overtimeAnnual).toBe(8250);
    expect(b.weekWorked).toBe(1045);
    expect(r2(b.weekly)).toBe(1004.81);
  });

  it('empty, zero and negative inputs give zeros, never NaN', () => {
    for (const b of [salaryToHourly(0), salaryToHourly(-100), salaryToHourly(50000, { hoursPerWeek: 40, weeksPerYear: 0 }), hourlyToSalary({ hourlyRate: -5, hoursPerWeek: 40, weeksPerYear: 52 })]) {
      for (const v of Object.values(b)) expect(Number.isFinite(v)).toBe(true);
      expect(b.hourly).toBeGreaterThanOrEqual(0);
    }
    expect(federalTakeHome(0).netAnnual).toBe(0);
  });
});

describe('amountGrid', () => {
  it('builds the curated grids', () => {
    expect(amountGrid(30000, 150000, 5000)).toHaveLength(25);
    const h = amountGrid(15, 50, 1);
    expect(h).toHaveLength(36);
    expect(h[0]).toBe(15);
    expect(h[35]).toBe(50);
    expect(amountGrid(10, 5, 1)).toEqual([]);
  });
});
