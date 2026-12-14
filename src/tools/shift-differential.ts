/**
 * Shift differential calculator (/shift-differential-calculator).
 *
 * A shift differential is extra pay per hour for less popular shifts (nights, weekends,
 * on-call). Under the FLSA it is part of the regular rate, so it raises the overtime rate too
 * (data/rules/flsa-overtime.json, DOL Fact Sheets #23 and #56C). The regular rate for the week is
 * all straight-time pay plus the differential, divided by all hours worked; overtime adds half of
 * that rate for each hour over 40.
 */
import { cents } from '../money';
import { FLSA_OVERTIME } from '../rules';

export type DifferentialType = 'flat' | 'percent';

export interface ShiftDiffInput {
  baseRate: number;
  type: DifferentialType;
  /** Dollars per hour (flat) or a fraction of the base rate (percent: 0.10 = 10%). */
  amount: number;
  /** All hours worked in the workweek. */
  totalHours: number;
  /** Hours paid the differential (capped at total hours). */
  differentialHours: number;
}

export interface ShiftDiffResult {
  /** Differential per hour in dollars. */
  differentialPerHour: number;
  /** Base rate + differential: what an hour on the differential shift pays at straight time. */
  shiftRate: number;
  differentialHours: number;
  differentialPay: number;
  /** Base rate × all hours. */
  basePay: number;
  /** (base pay + differential pay) ÷ total hours, rounded to cents. */
  regularRate: number;
  overtimeHours: number;
  overtimeRate: number;
  /** Extra half of the regular rate on each overtime hour. */
  overtimePremium: number;
  gross: number;
  /** Gross if overtime were paid on the base rate only (the common mistake). */
  grossIgnoringDifferential: number;
  /** Overtime owed because the differential raised the regular rate. */
  overtimeOnDifferential: number;
  /** Everything the differential adds to the week: differential pay + overtime on it. */
  weeklyCostOfDifferential: number;
}

export function shiftDifferential(input: ShiftDiffInput): ShiftDiffResult {
  const { overtime_multiplier: mult, weekly_threshold_hours: limit } = FLSA_OVERTIME.data;
  const base = Math.max(0, input.baseRate || 0);
  const total = Math.max(0, input.totalHours || 0);
  const diffHours = Math.min(total, Math.max(0, input.differentialHours || 0));
  const amount = Math.max(0, input.amount || 0);
  const differentialPerHour = input.type === 'percent' ? cents(base * amount) : cents(amount);
  const differentialPay = cents(differentialPerHour * diffHours);
  const basePay = cents(base * total);
  const regularRate = total > 0 ? (differentialPay > 0 ? cents((basePay + differentialPay) / total) : base) : base;
  const overtimeHours = Math.max(0, Math.round((total - limit) * 100) / 100);
  const overtimePremium = cents(regularRate * (mult - 1) * overtimeHours);
  const gross = cents(basePay + differentialPay + overtimePremium);
  const naivePremium = cents(base * (mult - 1) * overtimeHours);
  const grossIgnoringDifferential = cents(basePay + differentialPay + naivePremium);
  const overtimeOnDifferential = cents(overtimePremium - naivePremium);
  return {
    differentialPerHour,
    shiftRate: cents(base + differentialPerHour),
    differentialHours: diffHours,
    differentialPay,
    basePay,
    regularRate,
    overtimeHours,
    overtimeRate: cents(regularRate * mult),
    overtimePremium,
    gross,
    grossIgnoringDifferential,
    overtimeOnDifferential,
    weeklyCostOfDifferential: cents(differentialPay + overtimeOnDifferential),
  };
}

export interface EmployerCostInput {
  /** Differential pay + overtime on it, for one week. */
  weeklyCost: number;
  /** Weeks a year the schedule runs. */
  weeks: number;
  /** Employer Social Security and Medicare rates (from data/fica). */
  employerSocialSecurityRate: number;
  employerMedicareRate: number;
  employees?: number;
}

export interface EmployerCostResult {
  wagesPerEmployee: number;
  employerFicaPerEmployee: number;
  totalPerEmployee: number;
  total: number;
}

/**
 * Yearly cost of a differential to the employer: the wages plus the employer share of
 * Social Security and Medicare on them. Assumes the employee stays under the Social Security
 * wage base; FUTA, state unemployment and benefits are not included.
 */
export function differentialEmployerCost(input: EmployerCostInput): EmployerCostResult {
  const wages = cents(Math.max(0, input.weeklyCost) * Math.max(0, input.weeks));
  const fica = cents(wages * input.employerSocialSecurityRate) + cents(wages * input.employerMedicareRate);
  const per = cents(wages + fica);
  const n = Math.max(0, Math.floor(input.employees ?? 1));
  return { wagesPerEmployee: wages, employerFicaPerEmployee: cents(fica), totalPerEmployee: per, total: cents(per * n) };
}
