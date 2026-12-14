/**
 * Nevada: no state income tax on wages, so withholding is always $0.
 * No employee-paid state payroll deduction: the Modified Business Tax and unemployment
 * contributions are paid by employers and may not be deducted from wages.
 * Minimum wage $12.00 for all employees (two-tier rate ended July 1, 2024); no tip credit.
 * Daily overtime (NRS 608.018) is handled by the time card and overtime tools (OVERTIME_RULES.NV);
 * the paycheck calculator takes overtime hours as entered.
 */
import nv2026 from '../../data/states/nv/2026.json';
import nv2027 from '../../data/states/nv/2027.json';
import type { DataFile, TaxYear } from '../types';
import { noIncomeTaxModule } from './no-income-tax';
import type { StateModule } from './types';

export interface NvData {
  minimum_wage: number;
  minimum_wage_note: string;
  tip_credit_allowed: boolean;
  /** Daily overtime applies to employees paid less than this hourly rate (1.5× the minimum wage). */
  daily_overtime_rate_below: number;
  daily_overtime_after_hours: number;
}

export const NV_DATA: Record<TaxYear, DataFile<NvData>> = {
  2026: nv2026 as DataFile<NvData>,
  2027: nv2027 as DataFile<NvData>,
};

export const nevada: StateModule = {
  ...noIncomeTaxModule('NV', 'Nevada'),
  meta: (year) => [NV_DATA[year].meta],
};
