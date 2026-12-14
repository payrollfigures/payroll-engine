/**
 * Shared pieces for states with no income tax on wages and no employee-paid state payroll
 * deduction (Texas, Florida, Tennessee, Nevada): withholding is always $0, no withholding
 * certificate, no leave programs, no local wage taxes.
 */
import type { StateModule, StateWithholdingResult } from './types';

export function noIncomeTaxWithholding(stateName: string): StateWithholdingResult {
  return { amount: 0, steps: [{ label: `${stateName} has no state income tax on wages`, value: 0 }] };
}

/** The module fields every such state shares. */
export function noIncomeTaxModule(code: string, name: string): Omit<StateModule, 'meta'> {
  return {
    code,
    name,
    method: 'No state income tax on wages',
    formName: 'None',
    hasIncomeTax: false,
    years: [2027, 2026],
    inputs: () => [],
    // No state income tax, so no state taxable wages; these flags have no effect.
    wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
    withholding: () => noIncomeTaxWithholding(name),
    supplementalRate: () => null,
    leavePrograms: () => [],
  };
}
