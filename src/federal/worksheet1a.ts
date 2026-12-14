/**
 * Federal income tax withholding: IRS Pub 15-T Worksheet 1A
 * (Percentage Method Tables for Automated Payroll Systems), for Forms W-4 from 2020 or later,
 * plus the computational bridge for Forms W-4 from 2019 or earlier.
 */
import { applyRateTable, cents, clamp0 } from '../money';
import type { FilingStatus, RateTable } from '../types';

export interface FederalData {
  standard_deduction: { single: number; mfj: number; hoh: number; mfs: number };
  brackets: Record<FilingStatus, { over: number; rate: number }[]>;
  worksheet_1a: { line_1g: { mfj: number; other: number } };
  percentage_method_annual: {
    standard: Record<FilingStatus, RateTable>;
    step2_checkbox: Record<FilingStatus, RateTable>;
  };
  pre2020: {
    /** Annual value of one withholding allowance (line 1k). */
    allowance_value: number;
  };
  supplemental: { flat_rate: number; over_threshold_rate: number; threshold: number };
  obbba: {
    first_year: number;
    last_year: number;
    tips_cap: number;
    overtime_cap: { single: number; mfj: number };
    phaseout_start: { single: number; mfj: number };
    /** Reduction in the deduction per $1,000 (or part) of MAGI over the threshold; null if unconfirmed. */
    phaseout_per_1000: number | null;
  };
}

export type W4Input =
  | {
      form: '2020';
      filingStatus: FilingStatus;
      /** Step 2(c) checkbox: multiple jobs or spouse works. */
      step2: boolean;
      /** Step 3: total annual credit for dependents. */
      step3: number;
      /** Step 4(a): other annual income. */
      step4a: number;
      /** Step 4(b): annual deductions. */
      step4b: number;
      /** Step 4(c): extra withholding per pay period. */
      step4c: number;
      exempt?: boolean;
    }
  | {
      form: 'pre2020';
      /** Pre-2020 forms only had Single or Married. Married → MFJ table, otherwise Single. */
      married: boolean;
      allowances: number;
      /** Additional withholding per pay period (line 6 of the old form). */
      extra: number;
      exempt?: boolean;
    };

export interface Worksheet1AResult {
  /** Final federal income tax withholding for the period. */
  withholding: number;
  adjustedAnnualWage: number;
  tentativeAnnual: number;
  steps: { label: string; value: number }[];
}

/**
 * @param wagesPerPeriod taxable wages for the pay period (after pre-tax deductions that reduce FIT wages)
 * @param periods pay periods per year
 */
export function worksheet1A(
  fed: FederalData,
  w4: W4Input,
  wagesPerPeriod: number,
  periods: number,
): Worksheet1AResult {
  if (w4.exempt) {
    return { withholding: 0, adjustedAnnualWage: 0, tentativeAnnual: 0, steps: [{ label: 'Exempt from withholding', value: 0 }] };
  }
  const annualWages = wagesPerPeriod * periods; // 1c
  const steps: { label: string; value: number }[] = [
    { label: '1a Taxable wages this pay period', value: cents(wagesPerPeriod) },
    { label: '1b Pay periods per year', value: periods },
    { label: '1c Annual wages (1a × 1b)', value: cents(annualWages) },
  ];

  let adjusted: number;
  let table: RateTable;
  let credits = 0;
  let extra = 0;

  if (w4.form === '2020') {
    const line1e = annualWages + w4.step4a;
    const line1g = w4.step2 ? 0 : w4.filingStatus === 'mfj' ? fed.worksheet_1a.line_1g.mfj : fed.worksheet_1a.line_1g.other;
    const line1h = w4.step4b + line1g;
    adjusted = clamp0(line1e - line1h);
    steps.push(
      { label: '1d Step 4(a) other income', value: w4.step4a },
      { label: '1e Add 1c and 1d', value: cents(line1e) },
      { label: '1f Step 4(b) deductions', value: w4.step4b },
      { label: `1g ${w4.step2 ? 'Step 2 box checked: 0' : 'Standard amount'}`, value: line1g },
      { label: '1h Add 1f and 1g', value: cents(line1h) },
      { label: '1i Adjusted annual wage', value: cents(adjusted) },
    );
    table = (w4.step2 ? fed.percentage_method_annual.step2_checkbox : fed.percentage_method_annual.standard)[w4.filingStatus];
    credits = w4.step3;
    extra = w4.step4c;
  } else {
    const allowanceAmount = w4.allowances * fed.pre2020.allowance_value;
    adjusted = clamp0(annualWages - allowanceAmount);
    steps.push(
      { label: '1j Allowances on the 2019-or-earlier W-4', value: w4.allowances },
      { label: `1k 1j × ${fed.pre2020.allowance_value}`, value: allowanceAmount },
      { label: '1l Adjusted annual wage', value: cents(adjusted) },
    );
    // Pub 15-T: 2019-or-earlier forms use the STANDARD schedule; "married" → MFJ, otherwise Single.
    // This equals the computational bridge (Step 4(a) = the line 1g amount, Step 4(b) = allowances ×
    // allowance value), because the added Step 4(a) and the subtracted line 1g cancel out.
    table = fed.percentage_method_annual.standard[w4.married ? 'mfj' : 'single'];
    extra = w4.extra;
  }

  const tentativeAnnual = applyRateTable(table, adjusted); // 2g
  const tentativePeriod = tentativeAnnual / periods; // 2h
  const creditPeriod = credits / periods; // 3b
  const afterCredits = clamp0(tentativePeriod - creditPeriod); // 3c
  const withholding = cents(afterCredits + extra); // 4b
  steps.push(
    { label: '2g Tentative annual withholding (from the table)', value: cents(tentativeAnnual) },
    { label: '2h Divide by pay periods', value: cents(tentativePeriod) },
    { label: '3b Step 3 credits per period', value: cents(creditPeriod) },
    { label: '3c Subtract 3b from 2h', value: cents(afterCredits) },
    { label: '4a Extra withholding per period', value: extra },
    { label: '4b Withholding this pay period', value: withholding },
  );
  return { withholding, adjustedAnnualWage: adjusted, tentativeAnnual, steps };
}

/** Flat-rate supplemental withholding (Pub 15 §7): 22%, or 37% on the part of the year's supplemental wages over $1M. */
export function supplementalFlat(fed: FederalData, supplemental: number, supplementalYtdBefore = 0): number {
  const s = fed.supplemental;
  const before = Math.max(0, supplementalYtdBefore);
  const underCap = clamp0(Math.min(supplemental, s.threshold - before));
  const overCap = supplemental - underCap;
  return cents(underCap * s.flat_rate + overCap * s.over_threshold_rate);
}
