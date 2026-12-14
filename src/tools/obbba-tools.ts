/**
 * Helpers for the no-tax-on-overtime and no-tax-on-tips calculator pages.
 * The deduction itself (caps, phase-out, tax saved) comes from obbbaEstimate in ../obbba;
 * these functions only prepare its inputs and show the paycheck effect of a W-4 Step 4(b) entry.
 * Pure functions: no DOM, no I/O.
 */
import { cents, clamp0 } from '../money';
import type { FilingStatus, TaxYear } from '../types';
import { worksheet1A, type FederalData } from '../federal/worksheet1a';
import { annualMarginalRate, standardDeduction } from '../federal/annual';
import { ficaForPeriod, type FicaData } from '../fica';
import { obbbaEstimate, type ObbbaResult } from '../obbba';

/** Filing statuses a visitor can pick. Married filing separately cannot claim either deduction. */
export type ObbbaFilingStatus = FilingStatus | 'mfs';

/**
 * The FLSA-required overtime premium: only the part above straight time (the "half" of time and a half).
 * premium = regular rate × (FLSA multiplier − 1) × overtime hours × number of weeks (or pay periods).
 * Whatever the employer actually pays (double time, contract rates), only this part counts.
 */
export function flsaOvertimePremium(o: { rate: number; hours: number; count: number; multiplier: number }): number {
  return cents(clamp0(o.rate) * clamp0(o.multiplier - 1) * clamp0(o.hours) * clamp0(o.count));
}

/** Full overtime pay at the FLSA multiplier (straight time plus premium) for the same hours. */
export function flsaOvertimePay(o: { rate: number; hours: number; count: number; multiplier: number }): number {
  return cents(clamp0(o.rate) * clamp0(o.multiplier) * clamp0(o.hours) * clamp0(o.count));
}

/** Yearly tips from an average per shift. */
export function tipsFromShifts(perShift: number, shifts: number): number {
  return cents(clamp0(perShift) * clamp0(shifts));
}

/**
 * The lowest MAGI at which a deduction of `amount` (already capped) is fully phased out,
 * or null if the phase-out rate is not confirmed. The reduction is phaseout_per_1000 for each
 * full $1,000 over the threshold.
 */
export function phaseoutEndsAt(fed: FederalData, status: FilingStatus, amount: number): number | null {
  const o = fed.obbba;
  if (o.phaseout_per_1000 === null || o.phaseout_per_1000 <= 0) return null;
  const start = status === 'mfj' ? o.phaseout_start.mfj : o.phaseout_start.single;
  const steps = Math.ceil(clamp0(amount) / o.phaseout_per_1000);
  return start + steps * 1000;
}

export interface DeductionInput {
  year: TaxYear;
  status: ObbbaFilingStatus;
  /** Estimated modified AGI for the year. */
  magi: number;
  tips?: number;
  overtimePremium?: number;
}

export interface DeductionEstimate {
  /** false for married filing separately and for years outside the law. */
  eligible: boolean;
  reason: string | null;
  tipsCap: number;
  overtimeCap: number;
  /** Amounts after the cap, before the phase-out. */
  tipsWithinCap: number;
  overtimeWithinCap: number;
  phaseoutStart: number;
  /** Taxable income before and after the deduction (MAGI − standard deduction − deduction). */
  taxableBefore: number;
  taxableAfter: number;
  /** Federal bracket rate at taxable income before the deduction. */
  marginalRate: number;
  /** The engine result (caps, phase-out, tax saved). Zeroed when not eligible. */
  result: ObbbaResult;
}

/**
 * Deduction and federal tax saved at filing, assuming the standard deduction and no other
 * Schedule 1-A items. Reuses obbbaEstimate for the caps, phase-out and savings.
 */
export function estimateDeduction(fed: FederalData, input: DeductionInput): DeductionEstimate {
  const o = fed.obbba;
  const mfs = input.status === 'mfs';
  const status: FilingStatus = mfs ? 'single' : (input.status as FilingStatus);
  const tips = clamp0(input.tips ?? 0);
  const ot = clamp0(input.overtimePremium ?? 0);
  const magi = clamp0(input.magi);
  const overtimeCap = status === 'mfj' ? o.overtime_cap.mfj : o.overtime_cap.single;
  const taxableBefore = cents(clamp0(magi - standardDeduction(fed, mfs ? 'single' : status)));
  const base = obbbaEstimate(fed, {
    year: input.year,
    status,
    magi,
    tips: mfs ? 0 : tips,
    overtimePremium: mfs ? 0 : ot,
    taxableIncomeBefore: taxableBefore,
  });
  let reason: string | null = null;
  if (mfs) reason = 'Married people who file separately cannot claim this deduction. File jointly to claim it.';
  else if (!base.inEffect) reason = `This deduction applies to tax years ${o.first_year}–${o.last_year} only.`;
  const result: ObbbaResult = mfs
    ? { ...base, tipsDeduction: 0, overtimeDeduction: 0, totalDeduction: 0, estimatedFederalSavings: 0, phaseoutReduction: 0, phaseoutApplied: false }
    : base;
  return {
    eligible: !mfs && base.inEffect,
    reason,
    tipsCap: o.tips_cap,
    overtimeCap,
    tipsWithinCap: cents(Math.min(tips, o.tips_cap)),
    overtimeWithinCap: cents(Math.min(ot, overtimeCap)),
    phaseoutStart: status === 'mfj' ? o.phaseout_start.mfj : o.phaseout_start.single,
    taxableBefore,
    taxableAfter: cents(clamp0(taxableBefore - result.totalDeduction)),
    marginalRate: annualMarginalRate(fed, status, taxableBefore),
    result,
  };
}

export interface WithholdingEffect {
  periods: number;
  wagesPerPeriod: number;
  /** Federal income tax withheld per paycheck without and with the Step 4(b) amount. */
  before: number;
  after: number;
  /** before − after (positive = less withheld each paycheck). */
  perPaycheck: number;
  /** perPaycheck × periods. */
  annual: number;
  /** Social Security and Medicare per paycheck: the same either way. */
  socialSecurity: number;
  medicare: number;
}

/**
 * Per-paycheck federal withholding with and without the deduction on Form W-4 Step 4(b),
 * using Pub 15-T Worksheet 1A for a 2020-or-later W-4 with no other adjustments.
 * Assumes the yearly pay is spread evenly over the pay periods.
 */
export function withholdingEffect(
  fed: FederalData,
  fica: FicaData,
  o: { status: ObbbaFilingStatus; annualPay: number; periods: number; step4b: number },
): WithholdingEffect {
  const filingStatus: FilingStatus = o.status === 'mfs' ? 'single' : o.status;
  const periods = Math.max(1, Math.round(o.periods));
  const wagesPerPeriod = cents(clamp0(o.annualPay) / periods);
  const w4 = { form: '2020' as const, filingStatus, step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 };
  const before = worksheet1A(fed, w4, wagesPerPeriod, periods).withholding;
  const after = worksheet1A(fed, { ...w4, step4b: clamp0(o.step4b) }, wagesPerPeriod, periods).withholding;
  const f = ficaForPeriod(fica, wagesPerPeriod, 0);
  const perPaycheck = cents(before - after);
  return {
    periods,
    wagesPerPeriod,
    before,
    after,
    perPaycheck,
    annual: cents(perPaycheck * periods),
    socialSecurity: f.socialSecurity,
    medicare: f.medicare,
  };
}

/** Social Security and Medicare (employee share) still charged on an amount of tips or overtime pay, below the wage base. */
export function payrollTaxesOn(fica: FicaData, amount: number): number {
  return cents(clamp0(amount) * (fica.social_security.employee_rate + fica.medicare.employee_rate));
}
