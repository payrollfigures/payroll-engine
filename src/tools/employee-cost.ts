/**
 * Employer cost of one employee for a year: wages, employer Social Security and Medicare,
 * FUTA, state unemployment (SUTA, user-entered), workers' comp, benefits and other costs.
 * Pure functions: no DOM, no I/O.
 */
import type { FicaData } from '../fica';
import { clamp0 } from '../money';
// Half-cents round up (the shared money.ts cents() can round 602.50 × 6.2% = 37.355 down to 37.35).
import { centsHalfUp as cents } from './paycheck-codes';

export interface FutaData {
  /** Gross FUTA rate before the state credit (0.06). */
  rate: number;
  /** Wages per employee per year subject to FUTA. */
  wage_base: number;
  /** Maximum credit for state unemployment tax paid (0.054). */
  max_credit: number;
}

/** FUTA rate after the full state credit: 6.0% − 5.4% = 0.6%. */
export function futaNetRate(futa: FutaData): number {
  return Math.round((futa.rate - futa.max_credit) * 1e6) / 1e6;
}

/** Annual wages from salary or hourly pay. */
export function annualWagesFrom(payType: 'salary' | 'hourly', amount: number, hoursPerWeek: number, weeksPerYear = 52): number {
  if (payType === 'salary') return clamp0(amount);
  return clamp0(amount) * clamp0(hoursPerWeek) * clamp0(weeksPerYear);
}

export interface EmployeeCostInput {
  /** Gross wages for the year (FICA wages). */
  annualWages: number;
  /** Paid hours in the year, for cost per hour. */
  annualHours: number;
  /** FUTA rate after credit, as a decimal. Defaults to the full-credit rate. */
  futaRate?: number;
  /** State unemployment rate on the employer's notice, as a decimal. */
  sutaRate: number;
  /** State unemployment wage base per employee. */
  sutaWageBase: number;
  /** Employer-paid benefits for the year (health premiums, retirement match…). */
  benefitsAnnual: number;
  /** Workers' compensation as a share of wages (decimal). */
  workersCompRate: number;
  /** Any other yearly cost (equipment, training, payroll software). */
  otherAnnual: number;
}

export interface EmployeeCostResult {
  wages: number;
  socialSecurity: number;
  medicare: number;
  employerFica: number;
  futaWages: number;
  futa: number;
  sutaWages: number;
  suta: number;
  payrollTaxes: number;
  workersComp: number;
  benefits: number;
  other: number;
  total: number;
  /** Total ÷ annual hours (0 when hours are 0). */
  costPerHour: number;
  /** Total ÷ wages: the gross-to-cost multiplier (0 when wages are 0). */
  multiplier: number;
  /** Cost on top of wages. */
  overWages: number;
}

export function employeeCost(fica: FicaData, futa: FutaData, input: EmployeeCostInput): EmployeeCostResult {
  const wages = clamp0(input.annualWages);
  const socialSecurity = cents(Math.min(wages, fica.social_security.wage_base) * fica.social_security.employer_rate);
  const medicare = cents(wages * fica.medicare.employer_rate);
  const employerFica = cents(socialSecurity + medicare);
  const futaWages = Math.min(wages, futa.wage_base);
  const futaRate = input.futaRate === undefined ? futaNetRate(futa) : clamp0(input.futaRate);
  const futaTax = cents(futaWages * futaRate);
  const sutaWages = Math.min(wages, clamp0(input.sutaWageBase));
  const suta = cents(sutaWages * clamp0(input.sutaRate));
  const workersComp = cents(wages * clamp0(input.workersCompRate));
  const benefits = cents(clamp0(input.benefitsAnnual));
  const other = cents(clamp0(input.otherAnnual));
  const payrollTaxes = cents(employerFica + futaTax + suta);
  const total = cents(wages + payrollTaxes + workersComp + benefits + other);
  const hours = clamp0(input.annualHours);
  return {
    wages: cents(wages),
    socialSecurity,
    medicare,
    employerFica,
    futaWages: cents(futaWages),
    futa: futaTax,
    sutaWages: cents(sutaWages),
    suta,
    payrollTaxes,
    workersComp,
    benefits,
    other,
    total,
    costPerHour: hours > 0 ? cents(total / hours) : 0,
    multiplier: wages > 0 ? Math.round((total / wages) * 10000) / 10000 : 0,
    overWages: cents(total - wages),
  };
}
