/**
 * Pay raise: new pay from a percentage, a dollar amount or a new rate, and the estimated
 * change in take-home pay (calculatePaycheck before and after). Pure functions: no DOM, no I/O.
 */
import { calculatePaycheck } from '../paycheck';
import { cents, clamp0, PERIODS_PER_YEAR } from '../money';
import { getStateModule } from '../state/registry';
import type { StateInputValue } from '../state/types';
import type { FilingStatus, PayFrequency, TaxYear } from '../types';

export type PayBasis = 'hourly' | 'annual';
/** percent: raise as a % · amount: dollars added (per hour or per year, same basis as current pay) · newPay: the new rate. */
export type RaiseMode = 'percent' | 'amount' | 'newPay';

export interface RaiseInput {
  currentPay: number;
  basis: PayBasis;
  mode: RaiseMode;
  /** Percent as a number (3 = 3%), or dollars, depending on mode. */
  value: number;
  /** Used to turn hourly pay into yearly pay and back. Default 40 × 52. */
  hoursPerWeek?: number;
  weeksPerYear?: number;
}

export interface RaiseResult {
  hoursPerYear: number;
  current: { hourly: number; annual: number };
  next: { hourly: number; annual: number };
  /** Raise as a fraction (0.03 = 3%). 0 when current pay is 0. */
  raisePct: number;
  raise: { hourly: number; annual: number };
}

export function calculateRaise(input: RaiseInput): RaiseResult {
  const hoursPerYear = clamp0(input.hoursPerWeek ?? 40) * clamp0(input.weeksPerYear ?? 52);
  const cur = clamp0(input.currentPay);
  let next: number;
  if (input.mode === 'percent') next = cur * (1 + input.value / 100);
  else if (input.mode === 'amount') next = cur + input.value;
  else next = input.value;
  next = clamp0(next);
  const toAnnual = (v: number) => (input.basis === 'annual' ? v : v * hoursPerYear);
  const toHourly = (v: number) => (input.basis === 'hourly' ? v : hoursPerYear > 0 ? v / hoursPerYear : 0);
  const current = { hourly: toHourly(cur), annual: toAnnual(cur) };
  const nextPay = { hourly: toHourly(next), annual: toAnnual(next) };
  return {
    hoursPerYear,
    current,
    next: nextPay,
    raisePct: cur > 0 ? (next - cur) / cur : 0,
    raise: { hourly: nextPay.hourly - current.hourly, annual: nextPay.annual - current.annual },
  };
}

/** Gross pay per paycheck for a yearly amount: annual ÷ pay periods in the year. */
export function perPaycheck(annual: number, frequency: PayFrequency): number {
  return annual / PERIODS_PER_YEAR[frequency];
}

export interface TakeHomeChangeOptions {
  year?: TaxYear;
  frequency: PayFrequency;
  filingStatus?: FilingStatus;
  /** Two-letter code of a state the engine models; null or an unmodelled state = federal taxes only. */
  stateCode?: string | null;
}

export interface TakeHomeSide {
  grossPerPeriod: number;
  netPerPeriod: number;
  netAnnual: number;
  taxesAnnual: number;
}

export interface TakeHomeChange {
  before: TakeHomeSide;
  after: TakeHomeSide;
  /** Extra take-home per paycheck and per year. */
  netPerPeriod: number;
  netAnnual: number;
  grossAnnual: number;
  /** Share of the raise you keep after the modelled taxes (net change ÷ gross change). */
  keptShare: number;
  stateModelled: boolean;
}

/**
 * Estimated take-home before and after a raise, with a standard 2020+ W-4 and no pre-tax deductions.
 * State inputs use each state module's defaults.
 */
export function takeHomeChange(currentAnnual: number, newAnnual: number, opts: TakeHomeChangeOptions): TakeHomeChange {
  const year = opts.year ?? 2027;
  const status = opts.filingStatus ?? 'single';
  const mod = opts.stateCode ? getStateModule(opts.stateCode) : null;
  const modelled = !!(mod && mod.years.includes(year));
  let state: { code: string; inputs: Record<string, StateInputValue> } | null = null;
  if (mod && modelled && opts.stateCode) {
    const inputs: Record<string, StateInputValue> = {};
    for (const d of mod.inputs(year)) inputs[d.id] = d.default;
    state = { code: opts.stateCode, inputs };
  }
  const side = (annual: number): TakeHomeSide => {
    const r = calculatePaycheck({
      year,
      frequency: opts.frequency,
      payType: 'salary',
      salary: clamp0(annual),
      salaryPer: 'year',
      w4: { form: '2020', filingStatus: status, step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 },
      state,
    });
    return { grossPerPeriod: r.gross.perPeriod, netPerPeriod: r.net.perPeriod, netAnnual: r.net.annual, taxesAnnual: r.totalTaxes.annual };
  };
  const before = side(currentAnnual);
  const after = side(newAnnual);
  const grossAnnual = cents(clamp0(newAnnual) - clamp0(currentAnnual));
  const netAnnual = cents(after.netAnnual - before.netAnnual);
  return {
    before,
    after,
    netPerPeriod: cents(after.netPerPeriod - before.netPerPeriod),
    netAnnual,
    grossAnnual,
    keptShare: grossAnnual !== 0 ? netAnnual / grossAnnual : 0,
    stateModelled: modelled,
  };
}
