/**
 * Form W-4 (2020 and later) step by step: federal income tax withholding per paycheck as each step
 * is filled in, in the order the form runs. Uses the Pub 15-T Worksheet 1A engine. Pure functions.
 */
import { federalData } from '../data';
import { worksheet1A, type W4Input } from '../federal/worksheet1a';
import { cents, clamp0, PERIODS_PER_YEAR } from '../money';
import type { FilingStatus, PayFrequency, TaxYear } from '../types';

export interface W4StepsInput {
  year: TaxYear;
  frequency: PayFrequency;
  /** Wages per paycheck subject to federal income tax (after pre-tax deductions such as a 401(k)). */
  wagesPerPeriod: number;
  filingStatus: FilingStatus;
  step2: boolean;
  /** Step 3 total (annual). */
  step3: number;
  /** Step 4(a) other income (annual). */
  step4a: number;
  /** Step 4(b) deductions (annual). */
  step4b: number;
  /** Step 4(c) extra withholding per paycheck. */
  step4c: number;
  exempt: boolean;
}

export type W4StepKey = 'step1' | 'step2' | 'step3' | 'step4a' | 'step4b' | 'step4c' | 'exempt';

export interface W4StepRow {
  key: W4StepKey;
  label: string;
  /** What is entered on the form for this step, in words. */
  entry: string;
  /** Whether the step is used (something entered or the box checked). */
  used: boolean;
  /** Withholding per paycheck before this step is added (steps above it already applied). */
  before: number;
  /** Withholding per paycheck with this step added. */
  after: number;
  /** after − before, per paycheck. */
  change: number;
  /** change × paychecks a year. */
  changeAnnual: number;
}

export interface W4StepsResult {
  periods: number;
  rows: W4StepRow[];
  /** Withholding per paycheck with only Step 1 (filing status) filled in. */
  baseline: number;
  /** Withholding per paycheck with everything entered. */
  final: number;
  finalAnnual: number;
  /** Adjusted annual wage from Worksheet 1A with everything entered. */
  adjustedAnnualWage: number;
}

const STATUS_LABEL: Record<FilingStatus, string> = {
  single: 'Single or Married filing separately',
  mfj: 'Married filing jointly',
  hoh: 'Head of household',
};

export function filingStatusLabel(s: FilingStatus): string {
  return STATUS_LABEL[s];
}

const money = (n: number) => `$${cents(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** Withholding per paycheck as each W-4 step is added in form order. */
export function w4StepImpact(i: W4StepsInput): W4StepsResult {
  const fed = federalData(i.year).data;
  const periods = PERIODS_PER_YEAR[i.frequency];
  const wages = clamp0(i.wagesPerPeriod);
  const step3 = clamp0(i.step3);
  const step4a = clamp0(i.step4a);
  const step4b = clamp0(i.step4b);
  const step4c = clamp0(i.step4c);

  let w4: Extract<W4Input, { form: '2020' }> = { form: '2020', filingStatus: i.filingStatus, step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0, exempt: false };
  const wh = (x: W4Input) => worksheet1A(fed, x, wages, periods).withholding;
  const baseline = wh(w4);
  const rows: W4StepRow[] = [
    { key: 'step1', label: 'Step 1(c): filing status', entry: STATUS_LABEL[i.filingStatus], used: true, before: baseline, after: baseline, change: 0, changeAnnual: 0 },
  ];
  const add = (key: W4StepKey, label: string, entry: string, used: boolean, next: typeof w4) => {
    const before = wh(w4);
    w4 = next;
    const after = wh(w4);
    const change = cents(after - before);
    rows.push({ key, label, entry, used, before, after, change, changeAnnual: cents(change * periods) });
  };
  add('step2', 'Step 2(c): multiple jobs box', i.step2 ? 'Checked' : 'Not checked', i.step2, { ...w4, step2: i.step2 });
  add('step3', 'Step 3: dependents and other credits', step3 ? money(step3) : 'Blank', step3 > 0, { ...w4, step3 });
  add('step4a', 'Step 4(a): other income', step4a ? money(step4a) : 'Blank', step4a > 0, { ...w4, step4a });
  add('step4b', 'Step 4(b): deductions', step4b ? money(step4b) : 'Blank', step4b > 0, { ...w4, step4b });
  add('step4c', 'Step 4(c): extra withholding', step4c ? `${money(step4c)} per paycheck` : 'Blank', step4c > 0, { ...w4, step4c });
  add('exempt', 'Exempt from withholding', i.exempt ? 'Claimed' : 'Not claimed', i.exempt, { ...w4, exempt: i.exempt });

  const final = wh(w4);
  const full = worksheet1A(fed, w4, wages, periods);
  return { periods, rows, baseline, final, finalAnnual: cents(final * periods), adjustedAnnualWage: cents(full.adjustedAnnualWage) };
}

/** Step 4(c) amount per paycheck that spreads an annual shortfall over the paychecks left in the year. */
export function extraPerPaycheck(annualShortfall: number, paychecksLeft: number): number {
  if (paychecksLeft <= 0) return 0;
  return Math.ceil(clamp0(annualShortfall) / paychecksLeft);
}
