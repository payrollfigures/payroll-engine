/**
 * Washington: no state income tax on wages, so withholding is always $0.
 * Payroll deductions modelled:
 * - Paid Family & Medical Leave (ESD): employee share of the total premium, on wages up to the
 *   Social Security wage base. Employers with fewer than 50 employees need not pay the employer
 *   share, but the employee share is the same, so employer size does not change the paycheck.
 * - WA Cares Fund: 0.58% of all wages, no cap; $0 for employees with an approved ESD exemption.
 * Not modelled: the workers' compensation employee share. L&I lets employers deduct half of the
 * Medical Aid Fund premium per hour worked, but the hourly rate depends on each employer's risk
 * classification and experience factor.
 * Engine limitation: leave premiums are applied to Social Security wages; ESD's premium base is
 * gross wages excluding tips.
 */
import wa2026 from '../../data/states/wa/2026.json';
import wa2027 from '../../data/states/wa/2027.json';
import pfml2026 from '../../data/leave-programs/wa-pfml/2026.json';
import pfml2027 from '../../data/leave-programs/wa-pfml/2027.json';
import cares2026 from '../../data/leave-programs/wa-cares/2026.json';
import cares2027 from '../../data/leave-programs/wa-cares/2027.json';
import type { LeaveProgramData } from '../leave';
import type { DataFile, TaxYear } from '../types';
import type { StateInputValue, StateModule } from './types';

export interface WaData {
  minimum_wage: number;
  minimum_wage_note: string;
  youth_minimum_wage: number;
  seattle_minimum_wage: number;
  seattle_minimum_wage_note: string;
}

export interface WaPfmlData extends LeaveProgramData {
  /** Share of the total premium the employee pays (e.g. 0.707). */
  employee_share: number;
  employer_share: number;
  /** Employers with fewer than this many employees need not pay the employer share. */
  small_employer_threshold: number;
}

export const WA_DATA: Record<TaxYear, DataFile<WaData>> = {
  2026: wa2026 as DataFile<WaData>,
  2027: wa2027 as DataFile<WaData>,
};
export const WA_PFML: Record<TaxYear, DataFile<WaPfmlData>> = {
  2026: pfml2026 as DataFile<WaPfmlData>,
  2027: pfml2027 as DataFile<WaPfmlData>,
};
export const WA_CARES: Record<TaxYear, DataFile<LeaveProgramData>> = {
  2026: cares2026 as DataFile<LeaveProgramData>,
  2027: cares2027 as DataFile<LeaveProgramData>,
};

function isTrue(v: StateInputValue | undefined): boolean {
  return v === true || v === 'true' || v === 1 || v === '1' || v === 'on';
}

export function waLeavePrograms(year: TaxYear, inputs?: Record<string, StateInputValue>): LeaveProgramData[] {
  const pfml = WA_PFML[year].data;
  const cares = WA_CARES[year].data;
  const exempt = isTrue(inputs?.wacaresExempt);
  return [
    { short_name: pfml.short_name, name: pfml.name, total_rate: pfml.total_rate, employee_rate: pfml.employee_rate, wage_cap: pfml.wage_cap },
    exempt ? { ...cares, employee_rate: 0, name: `${cares.name} (approved exemption)` } : cares,
  ];
}

export const washington: StateModule = {
  code: 'WA',
  name: 'Washington',
  method: 'No state income tax on wages',
  formName: 'None',
  hasIncomeTax: false,
  years: [2027, 2026],
  inputs: () => [
    {
      id: 'wacaresExempt',
      label: 'I have an approved WA Cares exemption',
      type: 'checkbox',
      default: false,
      help: 'Only if ESD approved your exemption and you gave your employer the approval letter.',
    },
  ],
  // No state income tax, so no state taxable wages; these flags have no effect.
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding: () => ({
    amount: 0,
    steps: [{ label: 'Washington has no state income tax on wages', value: 0 }],
  }),
  supplementalRate: () => null,
  leavePrograms: (year, inputs) => waLeavePrograms(year, inputs),
  meta: (year) => [WA_DATA[year].meta, WA_PFML[year].meta, WA_CARES[year].meta],
};
