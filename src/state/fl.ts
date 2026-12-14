/**
 * Florida: no state income tax on wages (Fla. Const. Art. VII s. 5), so withholding is always $0.
 * No employee-paid state payroll deduction: reemployment tax is paid by employers and may not be
 * deducted from wages (s. 443.131 F.S.).
 * Minimum wage (Fla. Const. Art. X s. 24): $15.00 from Sept 30, 2026; CPI indexing from Jan 1, 2028.
 */
import fl2026 from '../../data/states/fl/2026.json';
import fl2027 from '../../data/states/fl/2027.json';
import type { DataFile, TaxYear } from '../types';
import { noIncomeTaxModule } from './no-income-tax';
import type { StateModule } from './types';

export interface FlData {
  /** Rate in force on Jan 1 of the year. */
  minimum_wage: number;
  minimum_wage_note: string;
  tipped_cash_wage: number;
  max_tip_credit: number;
  /** A rate change during the year, or null. */
  minimum_wage_change: { effective: string; minimum_wage: number; tipped_cash_wage: number } | null;
  /** ISO date of the next scheduled change. */
  next_change: string;
}

export const FL_DATA: Record<TaxYear, DataFile<FlData>> = {
  2026: fl2026 as DataFile<FlData>,
  2027: fl2027 as DataFile<FlData>,
};

export const florida: StateModule = {
  ...noIncomeTaxModule('FL', 'Florida'),
  meta: (year) => [FL_DATA[year].meta],
};
