/**
 * Texas: no state income tax on wages, so withholding is always $0.
 * No employee-paid state payroll deduction: Texas unemployment tax is paid by employers only.
 * Minimum wage: the Texas Minimum Wage Act adopts the federal $7.25 by reference.
 */
import tx2026 from '../../data/states/tx/2026.json';
import tx2027 from '../../data/states/tx/2027.json';
import type { DataFile, TaxYear } from '../types';
import { noIncomeTaxModule } from './no-income-tax';
import type { StateModule } from './types';

export interface TxData {
  minimum_wage: number;
  minimum_wage_note: string;
  tipped_cash_wage: number;
  max_tip_credit: number;
  /** Monthly tips above which a worker counts as a tipped employee under Texas law. */
  tipped_employee_monthly_tips: number;
}

export const TX_DATA: Record<TaxYear, DataFile<TxData>> = {
  2026: tx2026 as DataFile<TxData>,
  2027: tx2027 as DataFile<TxData>,
};

export const texas: StateModule = {
  ...noIncomeTaxModule('TX', 'Texas'),
  meta: (year) => [TX_DATA[year].meta],
};
