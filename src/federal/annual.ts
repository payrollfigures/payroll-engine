/**
 * Estimated annual federal income tax (what is owed at filing), as opposed to withholding.
 * Uses the Rev. Proc. brackets and standard deduction. Always labelled as an estimate.
 */
import { applyRateTable, cents, clamp0, marginalRate, tableFromBrackets } from '../money';
import type { FilingStatus } from '../types';
import type { FederalData } from './worksheet1a';

export function annualIncomeTax(fed: FederalData, status: FilingStatus, taxableIncome: number): number {
  return cents(applyRateTable(tableFromBrackets(fed.brackets[status]), clamp0(taxableIncome)));
}

export function annualMarginalRate(fed: FederalData, status: FilingStatus, taxableIncome: number): number {
  return marginalRate(tableFromBrackets(fed.brackets[status]), clamp0(taxableIncome));
}

export function standardDeduction(fed: FederalData, status: FilingStatus): number {
  return fed.standard_deduction[status];
}
