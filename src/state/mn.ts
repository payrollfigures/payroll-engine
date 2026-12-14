/**
 * Minnesota: Withholding Computer Formula from the Minnesota Income Tax Withholding Instruction
 * Booklet (2026 and 2027 editions, page 34), using allowances and marital status from Form W-4MN.
 *   Step 2: annual wages = wages per period × payroll periods (daily pay uses 360, not 260).
 *   Step 3: allowances × the per-allowance amount ($5,300 in 2026, $5,500 in 2027).
 *   Step 4: step 2 − step 3; if zero or less, nothing is withheld.
 *   Step 5: apply the single or married chart ("Married, but withhold at higher Single rate" uses single).
 *   Step 6: divide by the payroll periods. The booklet says the employer "may" round to the nearest
 *           dollar; this module does not (rounds to cents only), so results can differ by up to 50¢
 *           from an employer that rounds.
 * With no W-4MN on file the booklet requires single with zero allowances.
 * Supplemental payments listed separately may be withheld at the flat 6.25% (booklet, "Overtime,
 * Commissions, Bonuses, and Other Supplemental Payments", Method 2).
 * Leave: Minnesota Paid Leave, employee share up to half the standard rate, capped at the Social Security
 * wage base. Minnesota has no local income taxes.
 */
import mn2026 from '../../data/states/mn/2026.json';
import mn2027 from '../../data/states/mn/2027.json';
import pl2026 from '../../data/leave-programs/mn-paid-leave/2026.json';
import pl2027 from '../../data/leave-programs/mn-paid-leave/2027.json';
import { applyRateTable, cents, clamp0 } from '../money';
import type { LeaveProgramData } from '../leave';
import type { DataFile, RateTable, TaxYear } from '../types';
import { num, type StateModule } from './types';

export interface MnData {
  allowance: number;
  daily_periods: number;
  tables: { single: RateTable; married: RateTable };
  supplemental_rate: number;
  minimum_wage: number;
  training_wage: number;
  minimum_wage_note: string;
  /** Minnesota Fair Labor Standards Act overtime threshold (hours per week). */
  state_overtime_after_hours: number;
}

export const MN_DATA: Record<TaxYear, DataFile<MnData>> = {
  2026: mn2026 as DataFile<MnData>,
  2027: mn2027 as DataFile<MnData>,
};
export const MN_PAID_LEAVE: Record<TaxYear, DataFile<LeaveProgramData>> = {
  2026: pl2026 as DataFile<LeaveProgramData>,
  2027: pl2027 as DataFile<LeaveProgramData>,
};

export type MnStatus = 'single' | 'married' | 'married_single';

export function mnWithholding(d: MnData, wagesPerPeriod: number, periods: number, status: MnStatus, allowances: number, extra: number) {
  const p = periods === 260 ? d.daily_periods : periods;
  const annual = wagesPerPeriod * p;
  const allowanceAmt = allowances * d.allowance;
  const taxable = clamp0(annual - allowanceAmt);
  const table = status === 'married' ? d.tables.married : d.tables.single;
  const tax = taxable > 0 ? applyRateTable(table, taxable) : 0;
  const perPeriod = tax / p;
  return {
    amount: cents(perPeriod + extra),
    steps: [
      { label: `Annual wages (× ${p} payroll periods)`, value: cents(annual) },
      { label: `Allowances (${allowances} × $${d.allowance.toLocaleString('en-US')})`, value: allowanceAmt },
      { label: 'Wages after allowances (step 4)', value: cents(taxable) },
      { label: `Annual tax from the ${status === 'married' ? 'married' : 'single'} chart (step 5)`, value: cents(tax) },
      { label: 'Divided by payroll periods (step 6)', value: cents(perPeriod) },
      ...(extra ? [{ label: 'W-4MN additional withholding', value: extra }] : []),
    ],
  };
}

export const minnesota: StateModule = {
  code: 'MN',
  name: 'Minnesota',
  method: 'Minnesota Withholding Computer Formula (W-4MN allowances)',
  formName: 'W-4MN',
  years: [2027, 2026],
  inputs: () => [
    {
      id: 'status',
      label: 'W-4MN marital status',
      type: 'select',
      default: 'single',
      options: [
        { value: 'single', label: 'Single (or married but legally separated)' },
        { value: 'married', label: 'Married' },
        { value: 'married_single', label: 'Married, but withhold at higher Single rate' },
      ],
    },
    {
      id: 'allowances',
      label: 'W-4MN Minnesota allowances (line 1)',
      type: 'number',
      default: 2,
      min: 0,
      step: 1,
      help: 'Section 1 steps A–E: usually 1 for yourself, 1 if single with one job (or married with a non-working spouse), 1 if married, plus dependents and 1 for head of household. With no W-4MN, employers use 0.',
    },
    { id: 'extra', label: 'Additional MN withholding per paycheck (W-4MN line 2)', type: 'number', default: 0, min: 0, step: 1 },
    {
      id: 'paidLeave',
      label: 'Minnesota Paid Leave premium',
      type: 'select',
      default: 'employee_share',
      options: [
        { value: 'employee_share', label: 'Employer deducts the employee share' },
        { value: 'employer_pays', label: 'Employer pays the whole premium' },
      ],
    },
  ],
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    const d = MN_DATA[ctx.year].data;
    const s = String(ctx.inputs.status ?? 'single');
    const status: MnStatus = s === 'married' || s === 'married_single' ? s : 'single';
    return mnWithholding(
      d,
      ctx.wagesPerPeriod,
      ctx.periods,
      status,
      Math.max(0, Math.floor(num(ctx.inputs.allowances, 2))),
      Math.max(0, num(ctx.inputs.extra, 0)),
    );
  },
  supplementalRate: (year) => MN_DATA[year].data.supplemental_rate,
  leavePrograms: (year, inputs) => (String(inputs?.paidLeave ?? 'employee_share') === 'employer_pays' ? [] : [MN_PAID_LEAVE[year].data]),
  meta: (year) => [MN_DATA[year].meta, MN_PAID_LEAVE[year].meta],
};
