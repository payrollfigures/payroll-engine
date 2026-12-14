/**
 * Tennessee: no state income tax on wages (the Hall tax on interest and dividends ended for tax
 * periods beginning on or after Jan 1, 2021), so withholding is always $0.
 * No employee-paid state payroll deduction: unemployment premiums are paid by employers. The
 * professional privilege tax is billed to the professional annually, not withheld.
 * Minimum wage: no state law; FLSA employers pay the federal $7.25.
 */
import tn2026 from '../../data/states/tn/2026.json';
import tn2027 from '../../data/states/tn/2027.json';
import type { DataFile, TaxYear } from '../types';
import { noIncomeTaxModule } from './no-income-tax';
import type { StateModule } from './types';

export interface TnData {
  minimum_wage: number;
  minimum_wage_note: string;
  tipped_cash_wage: number;
  max_tip_credit: number;
}

export const TN_DATA: Record<TaxYear, DataFile<TnData>> = {
  2026: tn2026 as DataFile<TnData>,
  2027: tn2027 as DataFile<TnData>,
};

export const tennessee: StateModule = {
  ...noIncomeTaxModule('TN', 'Tennessee'),
  meta: (year) => [TN_DATA[year].meta],
};
