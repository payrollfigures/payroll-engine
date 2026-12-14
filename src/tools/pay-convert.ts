/**
 * Salary ↔ hourly conversion and a take-home estimate for the converter pages.
 * Pure functions: no DOM, no I/O. Amounts are not rounded inside the conversion;
 * callers round for display (cents() is applied to the take-home figures).
 */
import { calculatePaycheck } from '../paycheck';
import { cents, clamp0, PERIODS_PER_YEAR } from '../money';
import { FLSA_OVERTIME } from '../rules';
import type { FilingStatus, PayFrequency, TaxYear } from '../types';

export interface WorkSchedule {
  /** Paid hours in a normal week (straight time). */
  hoursPerWeek: number;
  /** Paid weeks in a year (52 = every week paid, including holidays and vacation). */
  weeksPerYear: number;
  /** Working days in a week, for the daily figure. */
  daysPerWeek?: number;
}

export const DEFAULT_SCHEDULE: Required<WorkSchedule> = { hoursPerWeek: 40, weeksPerYear: 52, daysPerWeek: 5 };

/** Paid hours in a year: hours per week × paid weeks. 40 × 52 = 2,080. */
export function annualHours(s: WorkSchedule): number {
  return clamp0(s.hoursPerWeek) * clamp0(s.weeksPerYear);
}

export interface PayBreakdown {
  hourly: number;
  /** Pay for one working day: hourly × (hours per week ÷ days per week). */
  daily: number;
  /** Pay for a week you work: hourly × hours per week (plus overtime, if any). */
  weekWorked: number;
  /** The year's pay spread over 52 weeks. Equals weekWorked when every week is paid. */
  weekly: number;
  biweekly: number;
  semimonthly: number;
  monthly: number;
  annual: number;
  /** Straight-time paid hours in the year. */
  hours: number;
}

function spread(annual: number, hourly: number, s: WorkSchedule, weekWorked: number): PayBreakdown {
  const days = s.daysPerWeek ?? DEFAULT_SCHEDULE.daysPerWeek;
  const hoursPerDay = days > 0 ? clamp0(s.hoursPerWeek) / days : 0;
  return {
    hourly,
    daily: hourly * hoursPerDay,
    weekWorked,
    weekly: annual / PERIODS_PER_YEAR.weekly,
    biweekly: annual / PERIODS_PER_YEAR.biweekly,
    semimonthly: annual / PERIODS_PER_YEAR.semimonthly,
    monthly: annual / PERIODS_PER_YEAR.monthly,
    annual,
    hours: annualHours(s),
  };
}

/** Annual salary → hourly rate and the other pay periods. Hourly = salary ÷ (hours per week × paid weeks). */
export function salaryToHourly(annualSalary: number, schedule: WorkSchedule = DEFAULT_SCHEDULE): PayBreakdown {
  const annual = clamp0(annualSalary);
  const hours = annualHours(schedule);
  const hourly = hours > 0 ? annual / hours : 0;
  return spread(annual, hourly, schedule, hourly * clamp0(schedule.hoursPerWeek));
}

export interface HourlyInput extends WorkSchedule {
  hourlyRate: number;
  /** Overtime hours in a normal week, on top of hoursPerWeek. */
  overtimeHoursPerWeek?: number;
  /** Defaults to the FLSA multiplier from data/rules/flsa-overtime.json. */
  overtimeMultiplier?: number;
}

export interface HourlyBreakdown extends PayBreakdown {
  /** Yearly pay from straight time only. */
  straightAnnual: number;
  /** Yearly pay from overtime hours. */
  overtimeAnnual: number;
  overtimeRate: number;
}

/** Hourly rate → yearly salary and the other pay periods. Annual = (rate × hours + rate × multiplier × overtime hours) × paid weeks. */
export function hourlyToSalary(input: HourlyInput): HourlyBreakdown {
  const rate = clamp0(input.hourlyRate);
  const weeks = clamp0(input.weeksPerYear);
  const mult = input.overtimeMultiplier ?? FLSA_OVERTIME.data.overtime_multiplier;
  const otRate = rate * mult;
  const straightWeek = rate * clamp0(input.hoursPerWeek);
  const otWeek = otRate * clamp0(input.overtimeHoursPerWeek ?? 0);
  const straightAnnual = straightWeek * weeks;
  const overtimeAnnual = otWeek * weeks;
  const annual = straightAnnual + overtimeAnnual;
  return { ...spread(annual, rate, input, straightWeek + otWeek), straightAnnual, overtimeAnnual, overtimeRate: otRate };
}

export interface TakeHomeOptions {
  year?: TaxYear;
  frequency?: PayFrequency;
  filingStatus?: FilingStatus;
}

export interface TakeHomeEstimate {
  frequency: PayFrequency;
  grossPerPeriod: number;
  netPerPeriod: number;
  netAnnual: number;
  federalIncomeTaxAnnual: number;
  ficaAnnual: number;
}

/**
 * Estimated take-home pay on a yearly gross: federal income tax withholding plus Social Security
 * and Medicare only. No state or local tax, no pre-tax deductions, standard 2020+ W-4 with no adjustments.
 */
export function federalTakeHome(annualGross: number, opts: TakeHomeOptions = {}): TakeHomeEstimate {
  const frequency = opts.frequency ?? 'biweekly';
  const r = calculatePaycheck({
    year: opts.year ?? 2027,
    frequency,
    payType: 'salary',
    salary: clamp0(annualGross),
    salaryPer: 'year',
    w4: { form: '2020', filingStatus: opts.filingStatus ?? 'single', step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 },
    state: null,
  });
  const annual = (k: string) => r.lines.find((l) => l.key === k)?.annual ?? 0;
  return {
    frequency,
    grossPerPeriod: r.gross.perPeriod,
    netPerPeriod: r.net.perPeriod,
    netAnnual: r.net.annual,
    federalIncomeTaxAnnual: annual('fit'),
    ficaAnnual: cents(annual('ss') + annual('medicare') + annual('addl_medicare')),
  };
}

/** Evenly spaced amounts from `from` to `to` inclusive, e.g. a $30,000–$150,000 grid in $5,000 steps. */
export function amountGrid(from: number, to: number, step: number): number[] {
  if (step <= 0 || to < from) return [];
  const out: number[] = [];
  for (let i = 0; from + i * step <= to + 1e-9; i++) out.push(Math.round((from + i * step) * 100) / 100);
  return out;
}
