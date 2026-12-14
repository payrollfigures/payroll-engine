/**
 * Arizona: Form A-4 elected percentage of gross taxable wages (ARS 43-401).
 * Withholding = gross taxable wages for the period × the percentage the employee elected on Form A-4,
 * rounded to cents, plus any extra amount per paycheck from box 1.
 * - Percentages offered on the A-4: 0.5%, 1.0%, 1.5%, 2.0%, 2.5%, 3.0%, 3.5%.
 * - Box 2 zero election (no Arizona liability expected): nothing withheld, and no extra amount.
 * - No A-4 filed (or an expired zero election): the ADOR default percentage (2.0%).
 * "Gross taxable wages" are federal Form W-2 box 1 wages, so pre-tax 401(k), Section 125 and
 * cafeteria-plan HSA contributions are excluded. The percentage is a withholding choice, not the
 * tax rate: Arizona's income tax is a flat 2.5% of Arizona taxable income, settled on the return.
 * ADOR publishes no flat supplemental rate; bonuses take the elected percentage like other wages.
 */
import az2026 from '../../data/states/az/2026.json';
import az2027 from '../../data/states/az/2027.json';
import { cents } from '../money';
import type { DataFile, TaxYear } from '../types';
import { num, type StateModule } from './types';

export interface AzData {
  income_tax_rate: number;
  withholding_percentages: number[];
  default_percentage: number;
  zero_election: boolean;
  minimum_wage: number;
  minimum_wage_note: string;
}

export const AZ_DATA: Record<TaxYear, DataFile<AzData>> = {
  2026: az2026 as DataFile<AzData>,
  2027: az2027 as DataFile<AzData>,
};

/** Input value for "no A-4 filed". */
export const AZ_NO_FORM = 'none';
/** Input value for the box 2 zero election. */
export const AZ_ZERO = 'zero';

const pctLabel = (r: number) => `${(r * 100).toFixed(1)}%`;

/** Resolve the A-4 input to a withholding percentage; unknown values fall back to the default. */
export function azElectedPercentage(d: AzData, election: string | number | boolean | undefined): { pct: number; zero: boolean; defaulted: boolean } {
  const v = String(election ?? AZ_NO_FORM);
  if (v === AZ_ZERO && d.zero_election) return { pct: 0, zero: true, defaulted: false };
  const n = Number(v);
  const match = Number.isFinite(n) ? d.withholding_percentages.find((p) => Math.abs(p - n) < 1e-9) : undefined;
  if (match !== undefined) return { pct: match, zero: false, defaulted: false };
  return { pct: d.default_percentage, zero: false, defaulted: true };
}

export function azWithholding(d: AzData, wagesPerPeriod: number, election: string | number | boolean | undefined, extra: number) {
  const { pct, zero, defaulted } = azElectedPercentage(d, election);
  if (zero) {
    return {
      amount: 0,
      steps: [
        { label: 'Gross taxable wages this pay period', value: cents(wagesPerPeriod) },
        { label: 'A-4 box 2: zero withholding elected', value: 0 },
      ],
    };
  }
  const tax = cents(wagesPerPeriod * pct);
  return {
    amount: cents(tax + extra),
    steps: [
      { label: 'Gross taxable wages this pay period', value: cents(wagesPerPeriod) },
      { label: defaulted ? `× ${pctLabel(pct)} (default, no A-4 filed)` : `× ${pctLabel(pct)} (A-4 election)`, value: tax },
      ...(extra ? [{ label: 'A-4 extra amount per paycheck', value: extra }] : []),
    ],
  };
}

export const arizona: StateModule = {
  code: 'AZ',
  name: 'Arizona',
  method: 'Form A-4 elected percentage of gross taxable wages',
  formName: 'A-4',
  years: [2027, 2026],
  inputs: (year) => {
    const d = AZ_DATA[year].data;
    return [
      {
        id: 'pct',
        label: 'A-4 withholding percentage',
        type: 'select',
        default: AZ_NO_FORM,
        options: [
          { value: AZ_NO_FORM, label: `No A-4 filed (default ${pctLabel(d.default_percentage)})` },
          ...d.withholding_percentages.map((p) => ({ value: String(p), label: pctLabel(p) })),
          ...(d.zero_election ? [{ value: AZ_ZERO, label: '0% – zero withholding election (no Arizona tax expected)' }] : []),
        ],
        help: 'This is the share of each paycheck withheld, not your tax rate. Arizona tax is settled on your return.',
      },
      { id: 'extra', label: 'Extra AZ withholding per paycheck (A-4 box 1)', type: 'number', default: 0, min: 0, step: 1 },
    ];
  },
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    const d = AZ_DATA[ctx.year].data;
    return azWithholding(d, ctx.wagesPerPeriod, ctx.inputs.pct, Math.max(0, num(ctx.inputs.extra, 0)));
  },
  supplementalRate: () => null,
  leavePrograms: () => [],
  meta: (year) => [AZ_DATA[year].meta],
};
