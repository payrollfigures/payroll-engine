/**
 * "No tax on tips" and "no tax on overtime" (P.L. 119-21, tax years 2025–2028).
 *
 * These are deductions claimed at filing on Schedule 1-A. They are NOT exclusions from wages:
 * - Social Security and Medicare are always charged as normal.
 * - Paycheck withholding changes only if the employee puts the estimate on Form W-4,
 *   Step 4(b) (the Deductions Worksheet). The calculator never lowers withholding by default.
 * - Only the FLSA-required overtime premium (the "half" of time-and-a-half) counts.
 *   State daily overtime, double time and contract overtime are not qualified overtime (IRS Notice 2025-69):
 *   only the premium the FLSA requires counts.
 * - State income taxes ignore the deduction until each state's conformity is confirmed.
 */
import { cents, clamp0 } from './money';
import type { FilingStatus, TaxYear } from './types';
import type { FederalData } from './federal/worksheet1a';
import { annualIncomeTax } from './federal/annual';

export interface ObbbaInput {
  year: TaxYear;
  status: FilingStatus;
  /** Modified AGI estimate for the phase-out. */
  magi: number;
  /** Qualified tips for the year (voluntary cash/charged tips in a listed occupation). */
  tips: number;
  /** FLSA-required overtime premium for the year (the "half" only). */
  overtimePremium: number;
  /** Taxable income before these deductions, for the savings estimate. */
  taxableIncomeBefore: number;
}

export interface ObbbaResult {
  inEffect: boolean;
  tipsDeduction: number;
  overtimeDeduction: number;
  totalDeduction: number;
  /** Reduction applied to each deduction by the income phase-out. */
  phaseoutReduction: number;
  phaseoutApplied: boolean;
  phaseoutConfirmed: boolean;
  estimatedFederalSavings: number;
  notes: string[];
}

function phaseout(fed: FederalData, status: FilingStatus, magi: number): { reduction: number; confirmed: boolean } {
  const o = fed.obbba;
  const start = status === 'mfj' ? o.phaseout_start.mfj : o.phaseout_start.single;
  const over = clamp0(magi - start);
  if (over === 0) return { reduction: 0, confirmed: true };
  if (o.phaseout_per_1000 === null) return { reduction: 0, confirmed: false };
  return { reduction: Math.floor(over / 1000) * o.phaseout_per_1000, confirmed: true };
}

export function obbbaEstimate(fed: FederalData, input: ObbbaInput): ObbbaResult {
  const o = fed.obbba;
  const notes: string[] = [];
  const inEffect = input.year >= o.first_year && input.year <= o.last_year;
  if (!inEffect) {
    return {
      inEffect,
      tipsDeduction: 0,
      overtimeDeduction: 0,
      totalDeduction: 0,
      phaseoutReduction: 0,
      phaseoutApplied: false,
      phaseoutConfirmed: true,
      estimatedFederalSavings: 0,
      notes: [`These deductions apply to tax years ${o.first_year}–${o.last_year} only.`],
    };
  }
  const { reduction, confirmed } = phaseout(fed, input.status, input.magi);
  if (!confirmed) {
    notes.push('Your income is above the phase-out threshold, and the phase-out rate is not yet confirmed, so the deduction shown is not reduced. Treat it as an upper bound.');
  }
  const otCap = input.status === 'mfj' ? o.overtime_cap.mfj : o.overtime_cap.single;
  const tipsDeduction = cents(clamp0(Math.min(clamp0(input.tips), o.tips_cap) - reduction));
  const overtimeDeduction = cents(clamp0(Math.min(clamp0(input.overtimePremium), otCap) - reduction));
  const totalDeduction = cents(tipsDeduction + overtimeDeduction);
  const before = annualIncomeTax(fed, input.status, input.taxableIncomeBefore);
  const after = annualIncomeTax(fed, input.status, input.taxableIncomeBefore - totalDeduction);
  notes.push('Social Security and Medicare are still charged on all tips and overtime pay.');
  notes.push('State income tax is calculated without this deduction until each state’s conformity is confirmed.');
  return {
    inEffect,
    tipsDeduction,
    overtimeDeduction,
    totalDeduction,
    phaseoutReduction: reduction,
    phaseoutApplied: reduction > 0,
    phaseoutConfirmed: confirmed,
    estimatedFederalSavings: cents(before - after),
    notes,
  };
}
