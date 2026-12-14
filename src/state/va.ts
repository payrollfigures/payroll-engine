/**
 * Virginia: annual withholding formula from the Virginia Tax withholding tables.
 * (G)P − [standard deduction + (E1 × personal exemption) + (E2 × age/blind exemption)] = T
 * W = tax on T from the 2 / 3 / 5 / 5.75% brackets; withholding = W ÷ P.
 * Virginia uses 300 pay periods for daily pay.
 */
import va2026 from '../../data/states/va/2026.json';
import va2027 from '../../data/states/va/2027.json';
import { applyRateTable, cents, clamp0 } from '../money';
import type { DataFile, RateTable, TaxYear } from '../types';
import { num, type StateModule } from './types';

export interface VaData {
  standard_deduction: number;
  personal_exemption: number;
  age_blind_exemption: number;
  daily_periods: number;
  brackets: RateTable;
  minimum_wage: number;
  minimum_wage_note: string;
}

export const VA_DATA: Record<TaxYear, DataFile<VaData>> = {
  2026: va2026 as DataFile<VaData>,
  2027: va2027 as DataFile<VaData>,
};

export function vaWithholding(d: VaData, wagesPerPeriod: number, periods: number, e1: number, e2: number, extra: number) {
  const p = periods === 260 ? d.daily_periods : periods;
  const annual = wagesPerPeriod * p;
  const deductions = d.standard_deduction + e1 * d.personal_exemption + e2 * d.age_blind_exemption;
  const taxable = clamp0(annual - deductions);
  const tax = applyRateTable(d.brackets, taxable);
  const perPeriod = cents(tax / p);
  return {
    amount: cents(perPeriod + extra),
    steps: [
      { label: `Annual wages (× ${p} periods)`, value: cents(annual) },
      { label: `Standard deduction`, value: d.standard_deduction },
      { label: `Personal/dependent exemptions (${e1} × $${d.personal_exemption})`, value: e1 * d.personal_exemption },
      { label: `Age 65+/blind exemptions (${e2} × $${d.age_blind_exemption})`, value: e2 * d.age_blind_exemption },
      { label: 'Taxable income', value: cents(taxable) },
      { label: 'Annual tax (2%, 3%, 5%, 5.75%)', value: cents(tax) },
      { label: 'Divided by pay periods', value: perPeriod },
      ...(extra ? [{ label: 'VA-4 additional withholding', value: extra }] : []),
    ],
  };
}

export const virginia: StateModule = {
  code: 'VA',
  name: 'Virginia',
  method: 'Virginia Tax annual withholding formula',
  formName: 'VA-4',
  years: [2027, 2026],
  inputs: () => [
    { id: 'e1', label: 'VA-4 personal and dependent exemptions', type: 'number', default: 1, min: 0, step: 1, help: '1 for yourself, 1 for a spouse not claiming their own, plus 1 per dependent.' },
    { id: 'e2', label: 'VA-4 age 65+ and blind exemptions', type: 'number', default: 0, min: 0, step: 1 },
    { id: 'extra', label: 'Additional VA withholding per paycheck', type: 'number', default: 0, min: 0, step: 1 },
  ],
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    return vaWithholding(
      VA_DATA[ctx.year].data,
      ctx.wagesPerPeriod,
      ctx.periods,
      Math.max(0, Math.floor(num(ctx.inputs.e1, 1))),
      Math.max(0, Math.floor(num(ctx.inputs.e2, 0))),
      Math.max(0, num(ctx.inputs.extra, 0)),
    );
  },
  supplementalRate: () => null,
  leavePrograms: () => [],
  meta: (year) => [VA_DATA[year].meta],
};
