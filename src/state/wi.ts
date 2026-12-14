/**
 * Wisconsin: Department of Revenue Publication W-166, "Alternate Method of Withholding Wisconsin
 * Income Tax" (the formula version of the wage-bracket tables; the old "Method B" was discontinued).
 *
 * (a) Annual gross earnings = wages for the payroll period × payroll periods in the year. "Wages" exclude
 *     401(k), HSA and Section 125 deductions (Wisconsin follows the federal definitions).
 * (b) Subtract the deduction amount from the formula, which phases out with income:
 *     single:  under $17,780 → $6,702; $17,780 to $73,630 → $6,702 − 12% × (gross − $17,780); $73,630+ → $0
 *     married: under $25,727 → $9,461; $25,727 to $73,032 → $9,461 − 20% × (gross − $25,727); $73,032+ → $0
 * (c) Subtract $400 × WT-4 exemptions → annual net wage (never below zero).
 * (d) Tax from the schedule: 3.54% / 4.65% over $12,760 / 5.30% over $25,520 / 7.65% over $280,950.
 * (e) Divide by the payroll periods.
 * Rounding: the W-166 worked examples carry the deduction and the annual tax in cents, then divide and
 * round the period amount to cents. We do the same. WT-4 additional withholding is added afterwards.
 * Supplemental wages: W-166 allows aggregation or flat percentages by estimated annual gross salary, so
 * there is no single flat rate and `supplementalRate` returns null (aggregate method).
 */
import wi2026 from '../../data/states/wi/2026.json';
import wi2027 from '../../data/states/wi/2027.json';
import { applyRateTable, cents, clamp0 } from '../money';
import type { DataFile, RateTable, TaxYear } from '../types';
import { num, type StateModule } from './types';

export type WiStatus = 'single' | 'married';

export interface WiDeductionRule {
  max: number;
  phase_out_start: number;
  phase_out_rate: number;
  zero_at: number;
}
export interface WiData {
  deduction: Record<WiStatus, WiDeductionRule>;
  exemption: number;
  brackets: RateTable;
  supplemental_flat: { at_least: number; rate: number }[];
  minimum_wage: number;
  minimum_wage_note: string;
}

export const WI_DATA: Record<TaxYear, DataFile<WiData>> = {
  2026: wi2026 as unknown as DataFile<WiData>,
  2027: wi2027 as unknown as DataFile<WiData>,
};

/** Step (b): the standard deduction amount for the annual gross earnings. */
export function wiDeduction(d: WiData, status: WiStatus, annualGross: number): number {
  const r = d.deduction[status];
  if (annualGross < r.phase_out_start) return r.max;
  if (annualGross >= r.zero_at) return 0;
  return cents(clamp0(r.max - r.phase_out_rate * (annualGross - r.phase_out_start)));
}

export function wiWithholdingAnnual(d: WiData, status: WiStatus, annualGross: number, exemptions: number) {
  const deduction = wiDeduction(d, status, annualGross);
  const afterDeduction = cents(annualGross - deduction);
  const exemptionAmt = exemptions * d.exemption;
  const net = cents(clamp0(afterDeduction - exemptionAmt));
  const tax = cents(applyRateTable(d.brackets, net));
  return {
    annual: tax,
    steps: [
      { label: 'Annual gross earnings', value: cents(annualGross) },
      { label: `Standard deduction (${status}, phased out with income)`, value: deduction },
      { label: `Exemptions (${exemptions} × $${d.exemption})`, value: exemptionAmt },
      { label: 'Annual net wage', value: net },
      { label: 'Annual tax (3.54%, 4.65%, 5.30%, 7.65%)', value: tax },
    ] as { label: string; value: number | string }[],
  };
}

export function wiWithholding(d: WiData, wagesPerPeriod: number, periods: number, status: WiStatus, exemptions: number, extra: number) {
  const { annual, steps } = wiWithholdingAnnual(d, status, wagesPerPeriod * periods, exemptions);
  const perPeriod = cents(annual / periods);
  steps.push({ label: `Divided by ${periods} pay periods`, value: perPeriod });
  if (extra) steps.push({ label: 'WT-4 additional withholding', value: extra });
  return { amount: cents(perPeriod + extra), steps };
}

/** W-166 approved flat percentage for supplemental pay, by estimated annual gross salary. */
export function wiSupplementalFlatRate(d: WiData, annualGross: number): number {
  let rate = d.supplemental_flat[0]?.rate ?? 0;
  for (const r of d.supplemental_flat) if (annualGross >= r.at_least) rate = r.rate;
  return rate;
}

export const wisconsin: StateModule = {
  code: 'WI',
  name: 'Wisconsin',
  method: 'Wisconsin DOR Publication W-166 alternate (formula) method',
  formName: 'WT-4',
  years: [2027, 2026],
  inputs: () => [
    {
      id: 'status',
      label: 'WT-4 withholding status',
      type: 'select',
      default: 'single',
      options: [
        { value: 'single', label: 'Single (or married but legally separated)' },
        { value: 'married', label: 'Married' },
      ],
    },
    { id: 'exemptions', label: 'WT-4 exemptions (you, spouse, dependents)', type: 'number', default: 1, min: 0, step: 1, help: 'Each exemption takes $400 a year off the wages Wisconsin tax is figured on. With no WT-4, employers use 0.' },
    { id: 'extra', label: 'Additional WI withholding per paycheck (WT-4 line 2)', type: 'number', default: 0, min: 0, step: 1 },
  ],
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    const raw = String(ctx.inputs.status ?? (ctx.federalStatus === 'mfj' ? 'married' : 'single'));
    const status: WiStatus = raw === 'married' ? 'married' : 'single';
    return wiWithholding(
      WI_DATA[ctx.year].data,
      ctx.wagesPerPeriod,
      ctx.periods,
      status,
      Math.max(0, Math.floor(num(ctx.inputs.exemptions, 1))),
      Math.max(0, num(ctx.inputs.extra, 0)),
    );
  },
  supplementalRate: () => null,
  leavePrograms: () => [],
  meta: (year) => [WI_DATA[year].meta],
};
