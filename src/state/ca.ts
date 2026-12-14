/**
 * California: EDD Method B (exact calculation), using the annual tables.
 * 1. Annual wages at or below the low-income exemption → no withholding.
 * 2. Subtract the estimated deduction (DE 4 additional allowances × per-allowance amount).
 * 3. Subtract the standard deduction.
 * 4. Apply the tax rate table for the filing status.
 * 5. Subtract the exemption allowance credit (regular allowances × credit per allowance).
 * 6. Divide by pay periods.
 */
import ca2026 from '../../data/states/ca/2026.json';
import ca2027 from '../../data/states/ca/2027.json';
import sdi2026 from '../../data/leave-programs/ca-sdi/2026.json';
import sdi2027 from '../../data/leave-programs/ca-sdi/2027.json';
import { applyRateTable, cents, clamp0 } from '../money';
import type { LeaveProgramData } from '../leave';
import type { DataFile, RateTable, TaxYear } from '../types';
import { num, type StateModule } from './types';

type Bucket = 'single' | 'married_0_1' | 'married_2plus' | 'hoh';
export interface CaData {
  low_income_exemption: Record<Bucket, number>;
  estimated_deduction_per_allowance: number;
  standard_deduction: Record<Bucket, number>;
  exemption_credit_per_allowance: number;
  tables: { single: RateTable; married: RateTable; hoh: RateTable };
  minimum_wage: number;
  minimum_wage_note: string;
}

export const CA_DATA: Record<TaxYear, DataFile<CaData>> = {
  2026: ca2026 as DataFile<CaData>,
  2027: ca2027 as DataFile<CaData>,
};
export const CA_SDI: Record<TaxYear, DataFile<LeaveProgramData>> = {
  2026: sdi2026 as DataFile<LeaveProgramData>,
  2027: sdi2027 as DataFile<LeaveProgramData>,
};

export type CaStatus = 'single' | 'married' | 'hoh';

export function caWithholdingAnnual(d: CaData, status: CaStatus, annualWages: number, allowances: number, estAllowances: number) {
  const bucket: Bucket = status === 'hoh' ? 'hoh' : status === 'married' ? (allowances >= 2 ? 'married_2plus' : 'married_0_1') : 'single';
  const steps: { label: string; value: number | string }[] = [{ label: 'Annual wages', value: cents(annualWages) }];
  const lowIncome = d.low_income_exemption[bucket];
  steps.push({ label: 'Low-income exemption (Table 1)', value: lowIncome });
  if (annualWages <= lowIncome) {
    steps.push({ label: 'Wages at or below the exemption: no withholding', value: 0 });
    return { annual: 0, steps };
  }
  const estimated = estAllowances * d.estimated_deduction_per_allowance;
  const std = d.standard_deduction[bucket];
  const taxable = clamp0(annualWages - estimated - std);
  const table = status === 'hoh' ? d.tables.hoh : status === 'married' ? d.tables.married : d.tables.single;
  const tax = applyRateTable(table, taxable);
  const credit = allowances * d.exemption_credit_per_allowance;
  const annual = cents(clamp0(tax - credit));
  steps.push(
    { label: `Estimated deduction (${estAllowances} × $${d.estimated_deduction_per_allowance})`, value: estimated },
    { label: 'Standard deduction (Table 3)', value: std },
    { label: 'Taxable income', value: cents(taxable) },
    { label: 'Tax from the rate table', value: cents(tax) },
    { label: `Exemption allowance credit (${allowances} × $${d.exemption_credit_per_allowance})`, value: cents(credit) },
    { label: 'Annual withholding', value: annual },
  );
  return { annual, steps };
}

export const california: StateModule = {
  code: 'CA',
  name: 'California',
  method: 'EDD Method B (exact calculation)',
  formName: 'DE 4',
  years: [2027, 2026],
  inputs: () => [
    {
      id: 'status',
      label: 'DE 4 filing status',
      type: 'select',
      default: 'single',
      options: [
        { value: 'single', label: 'Single, or married with two or more incomes' },
        { value: 'married', label: 'Married (one income)' },
        { value: 'hoh', label: 'Head of household' },
      ],
    },
    { id: 'allowances', label: 'Regular withholding allowances (DE 4 line 1a/1b)', type: 'number', default: 1, min: 0, step: 1 },
    { id: 'estAllowances', label: 'Allowances for estimated deductions (DE 4 line 1c)', type: 'number', default: 0, min: 0, step: 1 },
    { id: 'extra', label: 'Additional CA withholding per paycheck (DE 4 line 2)', type: 'number', default: 0, min: 0, step: 1 },
  ],
  wageRules: () => ({ excludes401k: true, excludesHsa: false, excludesSection125: true }),
  withholding(ctx) {
    const d = CA_DATA[ctx.year].data;
    const status = (String(ctx.inputs.status ?? 'single') as CaStatus);
    const allowances = Math.max(0, Math.floor(num(ctx.inputs.allowances, 1)));
    const est = Math.max(0, Math.floor(num(ctx.inputs.estAllowances, 0)));
    const extra = Math.max(0, num(ctx.inputs.extra, 0));
    const { annual, steps } = caWithholdingAnnual(d, status, ctx.wagesPerPeriod * ctx.periods, allowances, est);
    const amount = cents(annual / ctx.periods + extra);
    steps.push({ label: 'Divided by pay periods', value: cents(annual / ctx.periods) });
    if (extra) steps.push({ label: 'Additional withholding', value: extra });
    return { amount, steps };
  },
  supplementalRate: () => null,
  leavePrograms: (year) => [CA_SDI[year].data],
  meta: (year) => [CA_DATA[year].meta, CA_SDI[year].meta],
};
