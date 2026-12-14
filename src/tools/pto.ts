/**
 * PTO accrual calculator (/pto-accrual-calculator).
 *
 * Three common accrual methods:
 * - per hour worked: e.g. 1 hour of PTO for every 30 hours worked;
 * - a fixed number of hours each pay period;
 * - a yearly allowance spread evenly over the pay periods.
 * Optional balance cap (accrual pauses at the cap), planned use spread over the year, and a
 * year-end carryover limit. Pure arithmetic; no legal figures.
 */
import { PERIODS_PER_YEAR } from '../money';

export type AccrualMode = 'perHour' | 'perPeriod' | 'annual';
export type PtoFrequency = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly';

export const PTO_FREQUENCIES: PtoFrequency[] = ['weekly', 'biweekly', 'semimonthly', 'monthly'];

export interface PtoInput {
  mode: AccrualMode;
  frequency: PtoFrequency;
  /** perHour: hours earned … */
  earnHours?: number;
  /** … for every this many hours worked. */
  perHoursWorked?: number;
  /** perHour: hours worked in a typical week. */
  hoursPerWeek?: number;
  /** perPeriod: hours earned each pay period. */
  hoursPerPeriod?: number;
  /** annual: yearly allowance in hours. */
  annualHours?: number;
  startingBalance?: number;
  /** Maximum balance; accrual stops while the balance is at the cap. null/0 = no cap. */
  balanceCap?: number | null;
  /** PTO hours expected to be used over the year, spread evenly over the pay periods. */
  usedPerYear?: number;
  /** Most hours that carry into next year. null = no limit. */
  carryoverLimit?: number | null;
  /** Hourly rate, to value the balance in dollars. */
  hourlyRate?: number;
}

export interface PtoRow {
  period: number;
  accrued: number;
  used: number;
  balance: number;
  /** Accrual was cut short by the cap this period. */
  atCap: boolean;
}

export interface PtoResult {
  periodsPerYear: number;
  /** Uncapped accrual per pay period. */
  perPeriod: number;
  /** Uncapped accrual for a full year. */
  perYear: number;
  /** PTO per hour worked (perHour mode, or derived when hours per week are given). */
  perHourWorked: number | null;
  rows: PtoRow[];
  accruedTotal: number;
  usedTotal: number;
  /** Hours not earned because the balance was at the cap. */
  lostToCap: number;
  /** Planned hours that could not be taken because the balance ran out. */
  shortfall: number;
  endBalance: number;
  carriedOver: number;
  forfeited: number;
  /** Pay period in which the cap was first reached, or null. */
  capReachedIn: number | null;
  endBalanceValue: number | null;
}

const pos = (n: number | undefined | null) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0);
const r4 = (n: number) => Math.round(n * 10000) / 10000;

export function ptoAccrual(input: PtoInput): PtoResult {
  const periodsPerYear = PERIODS_PER_YEAR[input.frequency];
  let perYear = 0;
  let perHourWorked: number | null = null;
  if (input.mode === 'perHour') {
    const per = pos(input.perHoursWorked);
    perHourWorked = per > 0 ? pos(input.earnHours) / per : 0;
    perYear = perHourWorked * pos(input.hoursPerWeek) * 52;
  } else if (input.mode === 'perPeriod') {
    perYear = pos(input.hoursPerPeriod) * periodsPerYear;
  } else {
    perYear = pos(input.annualHours);
  }
  if (input.mode !== 'perHour' && pos(input.hoursPerWeek) > 0) perHourWorked = perYear / (pos(input.hoursPerWeek) * 52);
  const perPeriod = perYear / periodsPerYear;
  const cap = pos(input.balanceCap);
  const usePer = pos(input.usedPerYear) / periodsPerYear;

  let balance = pos(input.startingBalance);
  let accruedTotal = 0;
  let usedTotal = 0;
  let lostToCap = 0;
  let shortfall = 0;
  let capReachedIn: number | null = null;
  const rows: PtoRow[] = [];
  for (let p = 1; p <= periodsPerYear; p++) {
    let accrued = perPeriod;
    let atCap = false;
    if (cap > 0) {
      const room = Math.max(0, cap - balance);
      if (accrued >= room - 1e-9 && perPeriod > 0) {
        atCap = true;
        if (capReachedIn === null) capReachedIn = p;
      }
      lostToCap += Math.max(0, accrued - room);
      accrued = Math.min(accrued, room);
    }
    balance += accrued;
    const used = Math.min(usePer, balance);
    shortfall += usePer - used;
    balance -= used;
    accruedTotal += accrued;
    usedTotal += used;
    rows.push({ period: p, accrued: r4(accrued), used: r4(used), balance: r4(balance), atCap });
  }
  const limit = input.carryoverLimit;
  const carriedOver = typeof limit === 'number' && Number.isFinite(limit) && limit >= 0 ? Math.min(balance, limit) : balance;
  const rate = pos(input.hourlyRate);
  return {
    periodsPerYear,
    perPeriod: r4(perPeriod),
    perYear: r4(perYear),
    perHourWorked: perHourWorked === null ? null : r4(perHourWorked),
    rows,
    accruedTotal: r4(accruedTotal),
    usedTotal: r4(usedTotal),
    lostToCap: r4(lostToCap),
    shortfall: r4(shortfall),
    endBalance: r4(balance),
    carriedOver: r4(carriedOver),
    forfeited: r4(balance - carriedOver),
    capReachedIn,
    endBalanceValue: rate > 0 ? Math.round(balance * rate * 100) / 100 : null,
  };
}
