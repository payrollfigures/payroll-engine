/**
 * Illinois: Booklet IL-700-T automated payroll formula.
 * Tax = rate × (wages − (Line 1 allowances × basic + Line 2 allowances × additional) ÷ periods) + Line 3 extra.
 */
import il2026 from '../../data/states/il/2026.json';
import il2027 from '../../data/states/il/2027.json';
import { cents, clamp0 } from '../money';
import type { DataFile, TaxYear } from '../types';
import { num, type StateModule } from './types';

export interface IlData {
  rate: number;
  basic_allowance: number;
  additional_allowance: number;
  minimum_wage: number;
  minimum_wage_note: string;
}

export const IL_DATA: Record<TaxYear, DataFile<IlData>> = {
  2026: il2026 as DataFile<IlData>,
  2027: il2027 as DataFile<IlData>,
};

export function ilWithholding(d: IlData, wagesPerPeriod: number, periods: number, line1: number, line2: number, extra: number) {
  const allowance = (line1 * d.basic_allowance + line2 * d.additional_allowance) / periods;
  const taxable = clamp0(wagesPerPeriod - allowance);
  const tax = cents(taxable * d.rate);
  return {
    amount: cents(tax + extra),
    steps: [
      { label: 'Wages this pay period', value: cents(wagesPerPeriod) },
      { label: `Allowances: (${line1} × $${d.basic_allowance.toLocaleString('en-US')} + ${line2} × $${d.additional_allowance.toLocaleString('en-US')}) ÷ ${periods}`, value: cents(allowance) },
      { label: 'Taxable wages', value: cents(taxable) },
      { label: `× ${(d.rate * 100).toFixed(2)}%`, value: tax },
      ...(extra ? [{ label: 'IL-W-4 Line 3 additional', value: extra }] : []),
    ],
  };
}

export const illinois: StateModule = {
  code: 'IL',
  name: 'Illinois',
  method: 'Booklet IL-700-T automated payroll formula',
  formName: 'IL-W-4',
  years: [2027, 2026],
  inputs: () => [
    { id: 'line1', label: 'IL-W-4 Line 1 basic allowances', type: 'number', default: 1, min: 0, step: 1, help: 'Usually 1 for yourself, 2 if married and your spouse is not claimed elsewhere, plus dependents.' },
    { id: 'line2', label: 'IL-W-4 Line 2 additional allowances', type: 'number', default: 0, min: 0, step: 1, help: 'For age 65+ or legally blind.' },
    { id: 'extra', label: 'Additional IL withholding per paycheck (Line 3)', type: 'number', default: 0, min: 0, step: 1 },
  ],
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    const d = IL_DATA[ctx.year].data;
    return ilWithholding(
      d,
      ctx.wagesPerPeriod,
      ctx.periods,
      Math.max(0, Math.floor(num(ctx.inputs.line1, 1))),
      Math.max(0, Math.floor(num(ctx.inputs.line2, 0))),
      Math.max(0, num(ctx.inputs.extra, 0)),
    );
  },
  supplementalRate: () => null,
  leavePrograms: () => [],
  meta: (year) => [IL_DATA[year].meta],
};
