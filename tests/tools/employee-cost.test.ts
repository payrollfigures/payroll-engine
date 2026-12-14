/** Employer cost of an employee, 2027: FICA employer share, FUTA, SUTA, workers' comp, benefits. */
import { describe, expect, it } from 'vitest';
import { ficaData, ficaEmployerAnnual } from '../../src';
import { annualWagesFrom, employeeCost, futaNetRate, type FutaData } from '../../src/tools/employee-cost';
import futaFile from '../../data/futa/2027.json';

const f = ficaData(2027).data;
const futa = futaFile.data as FutaData;
const base = { annualHours: 2080, sutaRate: 0.03, sutaWageBase: 10000, benefitsAnnual: 0, workersCompRate: 0, otherAnnual: 0 };

describe('employeeCost', () => {
  it('FUTA after full credit is 6.0% − 5.4% = 0.6%', () => {
    expect(futaNetRate(futa)).toBe(0.006);
  });
  it('$60,000 salary: 4,590 FICA + 42 FUTA + 300 SUTA + 600 comp + 6,000 benefits = 71,532', () => {
    const r = employeeCost(f, futa, { ...base, annualWages: 60000, benefitsAnnual: 6000, workersCompRate: 0.01 });
    expect(r.socialSecurity).toBe(3720);
    expect(r.medicare).toBe(870);
    expect(r.employerFica).toBe(4590);
    expect(r.futa).toBe(42); // 7,000 × 0.6%
    expect(r.suta).toBe(300);
    expect(r.workersComp).toBe(600);
    expect(r.total).toBe(71532);
    expect(r.costPerHour).toBe(34.39); // 71,532 ÷ 2,080 = 34.3904
    expect(r.multiplier).toBe(1.1922);
  });
  it('$250,000: employer Social Security stops at the wage base (192,300 × 6.2% = 11,922.60)', () => {
    const r = employeeCost(f, futa, { ...base, annualWages: 250000 });
    expect(r.socialSecurity).toBe(11922.6);
    expect(r.medicare).toBe(3625);
    expect(r.employerFica).toBe(ficaEmployerAnnual(f, 250000));
  });
  it('wages under the FUTA and SUTA bases: taxed on actual wages', () => {
    const r = employeeCost(f, futa, { ...base, annualWages: 5000 });
    expect(r.futa).toBe(30);
    expect(r.suta).toBe(150);
  });
  it('credit reduction: a higher FUTA rate entered by the user is used as is', () => {
    const r = employeeCost(f, futa, { ...base, annualWages: 50000, futaRate: 0.012 });
    expect(r.futa).toBe(84);
  });
  it('half-cents round up: $602.50 × 6.2% = 37.355 → 37.36; × 1.45% = 8.73625 → 8.74', () => {
    const r = employeeCost(f, futa, { ...base, annualWages: 602.5 });
    expect(r.socialSecurity).toBe(37.36);
    expect(r.medicare).toBe(8.74);
    expect(r.employerFica).toBe(46.1);
  });
  it('worked examples on the page: $55,000 → 67,099.50 (1.22×); $18 × 25 h × 52 → 26,000.10; $240,000 → 277,444.60', () => {
    const a = employeeCost(f, futa, { ...base, annualWages: 55000, benefitsAnnual: 7000, workersCompRate: 0.01 });
    expect([a.socialSecurity, a.medicare, a.futa, a.suta, a.workersComp, a.total, a.costPerHour, a.multiplier]).toEqual([3410, 797.5, 42, 300, 550, 67099.5, 32.26, 1.22]);
    const b = employeeCost(f, futa, { ...base, annualWages: annualWagesFrom('hourly', 18, 25, 52), annualHours: 1300, workersCompRate: 0.02 });
    expect([b.wages, b.socialSecurity, b.medicare, b.workersComp, b.total, b.costPerHour]).toEqual([23400, 1450.8, 339.3, 468, 26000.1, 20]);
    const c = employeeCost(f, futa, { ...base, annualWages: 240000, benefitsAnnual: 18000, workersCompRate: 0.005, otherAnnual: 2500 });
    expect([c.socialSecurity, c.medicare, c.total]).toEqual([11922.6, 3480, 277444.6]);
  });
  it('zero wages and hours: zeros, no NaN or Infinity', () => {
    const r = employeeCost(f, futa, { ...base, annualWages: 0, annualHours: 0, benefitsAnnual: 500 });
    expect(r.total).toBe(500);
    expect(r.costPerHour).toBe(0);
    expect(r.multiplier).toBe(0);
  });
  it('hourly wages: $20 × 30 h × 52 = 31,200', () => {
    expect(annualWagesFrom('hourly', 20, 30, 52)).toBe(31200);
    expect(annualWagesFrom('salary', 45000, 40)).toBe(45000);
  });
});
