/**
 * Georgia: percentage method from the Georgia DOR Employer's Withholding Tax Guide (Tables E/F).
 * 1. Taxable wages for the period (401(k), HSA and Section 125 already excluded).
 * 2. Subtract the per-period standard deduction for the G-4 letter, as printed in Table E:
 *    column (1) married filing joint, one spouse working (letter C);
 *    column (2) single or head of household (letters A and D);
 *    column (3) married filing separate, or married filing joint with both spouses working (letter B).
 * 3. Subtract the per-period allowance amount (Table E column 4) × allowances
 *    (G-4 Line 4 dependents + Line 5 Georgia adjustments allowances; $5,000 a year each).
 *    With zero allowances only the standard deduction is subtracted.
 * 4. Multiply by the flat rate and round to cents, then add G-4 Line 6 additional withholding.
 * The guide prints the per-period amounts already rounded to cents (e.g. $576.92 biweekly); those
 * printed figures are used as-is, as in the guide's own worked examples. "Daily (misc.)" uses the
 * guide's daily column (annual ÷ 365). Line 8 exempt → no withholding. No G-4 → single, zero allowances.
 * Since the 2026 guide there is no personal allowance; bonuses are withheld at the flat rate.
 */
import ga2026 from '../../data/states/ga/2026.json';
import ga2027 from '../../data/states/ga/2027.json';
import { cents, clamp0 } from '../money';
import type { DataFile, TaxYear } from '../types';
import { num, type StateModule } from './types';

export interface GaTableERow {
  /** Column (1): married filing joint (one spouse working). */
  mfj: number;
  /** Column (2): single or head of household. */
  single_hoh: number;
  /** Column (3): married filing separate (and married filing joint, both working). */
  mfs: number;
  /** Column (4): amount per allowance. */
  allowance: number;
}

export type GaFrequency = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly' | 'quarterly' | 'semiannual' | 'annual' | 'daily';

export interface GaData {
  rate: number;
  supplemental_rate: number;
  standard_deduction_annual: { single: number; mfj_one_income: number; mfs_or_mfj_both: number; hoh: number };
  allowance_annual: number;
  table_e: Record<GaFrequency, GaTableERow>;
  rate_before_change: number;
  rate_change_withholding_date: string;
  minimum_wage: number;
  flsa_minimum_wage: number;
  minimum_wage_note: string;
}

export const GA_DATA: Record<TaxYear, DataFile<GaData>> = {
  2026: ga2026 as DataFile<GaData>,
  2027: ga2027 as DataFile<GaData>,
};

/** G-4 Line 3 filing status, split so MFS and MFJ-both-working can be chosen separately (both use letter B). */
export type GaStatus = 'single' | 'mfj_both' | 'mfj_one' | 'mfs' | 'hoh';

const PERIOD_ROW: Record<number, GaFrequency> = {
  52: 'weekly',
  26: 'biweekly',
  24: 'semimonthly',
  12: 'monthly',
  4: 'quarterly',
  2: 'semiannual',
  1: 'annual',
  260: 'daily',
};

export function gaLetter(status: GaStatus): 'A' | 'B' | 'C' | 'D' {
  return status === 'mfj_one' ? 'C' : status === 'hoh' ? 'D' : status === 'single' ? 'A' : 'B';
}

/** Per-period standard deduction and allowance amount from Table E (falls back to annual ÷ periods for other frequencies). */
export function gaTableAmounts(d: GaData, status: GaStatus, periods: number) {
  const key = PERIOD_ROW[periods];
  const row: GaTableERow = key
    ? d.table_e[key]
    : {
        mfj: cents(d.standard_deduction_annual.mfj_one_income / periods),
        single_hoh: cents(d.standard_deduction_annual.single / periods),
        mfs: cents(d.standard_deduction_annual.mfs_or_mfj_both / periods),
        allowance: cents(d.allowance_annual / periods),
      };
  const std = status === 'mfj_one' ? row.mfj : status === 'single' || status === 'hoh' ? row.single_hoh : row.mfs;
  return { std, allowance: row.allowance };
}

export function gaWithholding(d: GaData, wagesPerPeriod: number, periods: number, status: GaStatus, allowances: number, extra: number, exempt = false) {
  if (exempt) {
    return { amount: 0, steps: [{ label: 'G-4 Line 8: exempt from withholding', value: 0 }] };
  }
  const { std, allowance } = gaTableAmounts(d, status, periods);
  const allowanceTotal = cents(allowances * allowance);
  const taxable = cents(clamp0(wagesPerPeriod - std - allowanceTotal));
  const tax = cents(taxable * d.rate);
  return {
    amount: cents(tax + extra),
    steps: [
      { label: 'Wages this pay period', value: cents(wagesPerPeriod) },
      { label: `Standard deduction (G-4 letter ${gaLetter(status)}, Table E)`, value: std },
      { label: `Allowances: ${allowances} × $${allowance.toFixed(2)}`, value: allowanceTotal },
      { label: 'Wages subject to withholding', value: taxable },
      { label: `× ${(d.rate * 100).toFixed(2)}%`, value: tax },
      ...(extra ? [{ label: 'G-4 Line 6 additional withholding', value: extra }] : []),
    ],
  };
}

const STATUSES: GaStatus[] = ['single', 'mfj_both', 'mfj_one', 'mfs', 'hoh'];

export const georgia: StateModule = {
  code: 'GA',
  name: 'Georgia',
  method: 'Georgia DOR Employer’s Tax Guide percentage method (Table E)',
  formName: 'G-4',
  years: [2027, 2026],
  inputs: () => [
    {
      id: 'status',
      label: 'G-4 marital status (Line 3)',
      type: 'select',
      default: 'single',
      options: [
        { value: 'single', label: 'A – Single' },
        { value: 'mfj_both', label: 'B – Married filing jointly, both spouses working' },
        { value: 'mfs', label: 'B – Married filing separately' },
        { value: 'mfj_one', label: 'C – Married filing jointly, one spouse working' },
        { value: 'hoh', label: 'D – Head of household' },
      ],
      help: 'With no G-4 on file, employers withhold as single with zero allowances.',
    },
    { id: 'dependents', label: 'Dependent allowances (G-4 Line 4)', type: 'number', default: 0, min: 0, step: 1 },
    { id: 'adjustments', label: 'Georgia adjustments allowances (G-4 Line 5)', type: 'number', default: 0, min: 0, step: 1, help: 'From the G-4 worksheet: itemized deductions above the Georgia standard deduction and Georgia adjustments, ÷ $5,000.' },
    { id: 'extra', label: 'Additional GA withholding per paycheck (G-4 Line 6)', type: 'number', default: 0, min: 0, step: 1 },
    { id: 'exempt', label: 'Exempt from Georgia withholding (G-4 Line 8)', type: 'checkbox', default: false },
  ],
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    const d = GA_DATA[ctx.year].data;
    const raw = String(ctx.inputs.status ?? 'single') as GaStatus;
    const status = STATUSES.includes(raw) ? raw : 'single';
    const allowances =
      Math.max(0, Math.floor(num(ctx.inputs.dependents, 0))) + Math.max(0, Math.floor(num(ctx.inputs.adjustments, 0)));
    const exempt = ctx.inputs.exempt === true || ctx.inputs.exempt === 'true';
    return gaWithholding(d, ctx.wagesPerPeriod, ctx.periods, status, allowances, Math.max(0, num(ctx.inputs.extra, 0)), exempt);
  },
  supplementalRate: (year) => GA_DATA[year].data.supplemental_rate,
  leavePrograms: () => [],
  meta: (year) => [GA_DATA[year].meta],
};
