/**
 * Self-employment tax (Schedule SE, regular method) plus Additional Medicare Tax on
 * self-employment income (Form 8959 Part II), a rough federal income tax estimate,
 * and a 1099 vs W-2 comparison. Pure functions: no DOM, no I/O.
 */
import { annualIncomeTax, standardDeduction } from '../federal/annual';
import type { FederalData } from '../federal/worksheet1a';
import type { FicaData } from '../fica';
import { clamp0 } from '../money';
// Half-cents round up (the shared money.ts cents() can round (83,115 − 50,000) × 0.9% = 298.035 down to 298.03).
import { centsHalfUp as cents } from './paycheck-codes';

export type SeFilingStatus = 'single' | 'mfj' | 'hoh' | 'mfs';

export interface SelfEmploymentData {
  /** Share of net profit that counts as net earnings from self-employment (0.9235). */
  net_earnings_factor: number;
  social_security_rate: number;
  medicare_rate: number;
  /** No SE tax when net earnings (after the factor) are below this. */
  minimum_net_earnings: number;
  /** Share of SE tax deductible in figuring AGI (0.5). */
  deductible_share: number;
  additional_medicare: { rate: number; threshold: Record<SeFilingStatus, number> };
}

export interface SeInput {
  /** Net profit from self-employment (Schedule C line 31, and similar). */
  netProfit: number;
  /** Social Security wages from W-2 jobs (box 3 + box 7). */
  w2SsWages?: number;
  /** Medicare wages from W-2 jobs (box 5). */
  w2MedicareWages?: number;
  status: SeFilingStatus;
}

export interface SeResult {
  /** Net profit × 92.35% (Schedule SE line 4a/6). */
  netEarnings: number;
  /** Net earnings under the minimum: no SE tax. */
  belowMinimum: boolean;
  /** Wage base left after W-2 Social Security wages (line 9). */
  ssRoom: number;
  /** Net earnings taxed for Social Security. */
  ssEarnings: number;
  socialSecurity: number;
  medicare: number;
  /** Social Security + Medicare (Schedule SE line 12). */
  seTax: number;
  /** Deduction for half of SE tax (Schedule SE line 13). */
  deduction: number;
  /** Additional Medicare threshold after W-2 Medicare wages. */
  addlThreshold: number;
  additionalMedicare: number;
  /** SE tax + Additional Medicare. */
  total: number;
  /** total ÷ net profit (0–1). */
  effectiveRate: number;
}

export function selfEmploymentTax(se: SelfEmploymentData, fica: FicaData, input: SeInput): SeResult {
  const profit = clamp0(input.netProfit);
  const netEarnings = cents(profit * se.net_earnings_factor);
  const belowMinimum = netEarnings < se.minimum_net_earnings;
  const base = belowMinimum ? 0 : netEarnings;
  const ssRoom = clamp0(fica.social_security.wage_base - clamp0(input.w2SsWages ?? 0));
  const ssEarnings = Math.min(base, ssRoom);
  const socialSecurity = cents(ssEarnings * se.social_security_rate);
  const medicare = cents(base * se.medicare_rate);
  const seTax = cents(socialSecurity + medicare);
  const deduction = cents(seTax * se.deductible_share);
  const addlThreshold = clamp0(se.additional_medicare.threshold[input.status] - clamp0(input.w2MedicareWages ?? 0));
  const additionalMedicare = cents(clamp0(base - addlThreshold) * se.additional_medicare.rate);
  const total = cents(seTax + additionalMedicare);
  return {
    netEarnings,
    belowMinimum,
    ssRoom,
    ssEarnings: cents(ssEarnings),
    socialSecurity,
    medicare,
    seTax,
    deduction,
    addlThreshold,
    additionalMedicare,
    total,
    effectiveRate: profit > 0 ? total / profit : 0,
  };
}

export interface IncomeTaxEstimate {
  agi: number;
  standardDeduction: number;
  taxableIncome: number;
  /** Income tax on everything: profit plus W-2 wages. */
  incomeTax: number;
  /** Income tax on the W-2 wages alone: roughly what withholding at the job is meant to cover. */
  w2OnlyTax: number;
  /** incomeTax − w2OnlyTax: the extra income tax the self-employment profit adds. */
  taxOnProfit: number;
}

/**
 * Rough federal income tax for the year: net profit + W-2 wages − half of SE tax − standard deduction,
 * through the 2027 brackets. Ignores the QBI deduction, credits, other income and itemizing.
 * Also splits out the part the profit adds on top of the W-2 wages alone, which is what quarterly
 * estimated payments need to cover when the job's withholding covers the job's own tax.
 * Returns null for married filing separately (no separate bracket table in the data file).
 */
export function seIncomeTaxEstimate(
  fed: FederalData,
  seResult: SeResult,
  input: { netProfit: number; w2Wages?: number; status: SeFilingStatus },
): IncomeTaxEstimate | null {
  if (input.status === 'mfs') return null;
  const w2 = clamp0(input.w2Wages ?? 0);
  const agi = clamp0(clamp0(input.netProfit) + w2 - seResult.deduction);
  const std = standardDeduction(fed, input.status);
  const taxableIncome = clamp0(agi - std);
  const incomeTax = annualIncomeTax(fed, input.status, taxableIncome);
  const w2OnlyTax = annualIncomeTax(fed, input.status, clamp0(w2 - std));
  return {
    agi: cents(agi),
    standardDeduction: std,
    taxableIncome: cents(taxableIncome),
    incomeTax,
    w2OnlyTax,
    taxOnProfit: cents(clamp0(incomeTax - w2OnlyTax)),
  };
}

export interface W2vs1099 {
  gross: number;
  /** What an employee pays: Social Security + Medicare + Additional Medicare withholding. */
  employeeFica: number;
  /** What the employer pays on top for an employee. */
  employerFica: number;
  /** What a self-employed person pays on the same amount of net profit. */
  seTotal: number;
  /** Half of SE tax, deductible on the 1040. */
  seDeduction: number;
  /** seTotal − employeeFica. */
  extra: number;
}

/** The same gross as W-2 wages or as 1099 net profit, no other income. */
export function compareW2vs1099(se: SelfEmploymentData, fica: FicaData, gross: number, status: SeFilingStatus = 'single'): W2vs1099 {
  const g = clamp0(gross);
  const ssWages = Math.min(g, fica.social_security.wage_base);
  const employeeFica = cents(
    cents(ssWages * fica.social_security.employee_rate) +
      cents(g * fica.medicare.employee_rate) +
      cents(clamp0(g - fica.additional_medicare.withholding_threshold) * fica.additional_medicare.employee_rate),
  );
  const employerFica = cents(cents(ssWages * fica.social_security.employer_rate) + cents(g * fica.medicare.employer_rate));
  const s = selfEmploymentTax(se, fica, { netProfit: g, status });
  return {
    gross: cents(g),
    employeeFica,
    employerFica,
    seTotal: s.total,
    seDeduction: s.deduction,
    extra: cents(s.total - employeeFica),
  };
}

/** Even quarterly estimated payments (Form 1040-ES) for an annual amount. */
export function quarterlyPayment(annual: number): number {
  return cents(clamp0(annual) / 4);
}
