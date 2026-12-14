import type { DataMeta, FilingStatus, TaxYear } from '../types';
import type { LeaveProgramData } from '../leave';

export type StateInputValue = number | string | boolean;

export interface StateInputDef {
  id: string;
  label: string;
  type: 'number' | 'select' | 'checkbox';
  default: StateInputValue;
  options?: { value: string; label: string }[];
  help?: string;
  min?: number;
  max?: number;
  step?: number;
}

export interface StateContext {
  year: TaxYear;
  periods: number;
  /** State taxable wages for the period, after the pre-tax deductions this state excludes. */
  wagesPerPeriod: number;
  inputs: Record<string, StateInputValue>;
  /** Federal W-4 filing status, used to pre-fill state defaults. */
  federalStatus: FilingStatus;
  /** Gross pay for the period (before any pre-tax deduction). Set for local taxes. */
  grossPerPeriod?: number;
  /** Social Security / Medicare wages for the period. Set for local taxes. */
  ficaWagesPerPeriod?: number;
}

/** A local (city, county, district or transit) tax withheld from the paycheck. */
export interface LocalWithholding {
  /** Stable id, e.g. "detroit" or "or_transit". Becomes the result line key `local_{key}`. */
  key: string;
  /** Pay-stub style label, e.g. "Detroit city income tax". */
  label: string;
  /** Amount for this pay period. */
  amount: number;
  /** Optional note shown under the line. */
  note?: string;
  steps?: { label: string; value: number | string }[];
}

export interface StateWithholdingResult {
  amount: number;
  steps: { label: string; value: number | string }[];
}

/** Which pre-tax deductions reduce this state's taxable wages. */
export interface StateWageRules {
  excludes401k: boolean;
  excludesHsa: boolean;
  excludesSection125: boolean;
}

export interface StateModule {
  code: string;
  name: string;
  /** Short description of the withholding method, e.g. "EDD DE 44 Method B (exact calculation)". */
  method: string;
  /** false for states with no income tax on wages: no income-tax line is shown. Default true. */
  hasIncomeTax?: boolean;
  /** The state's withholding certificate, e.g. "DE 4". */
  formName: string;
  years: TaxYear[];
  inputs(year: TaxYear): StateInputDef[];
  wageRules(year: TaxYear): StateWageRules;
  withholding(ctx: StateContext): StateWithholdingResult;
  /** Flat supplemental (bonus) withholding rate, or null to use the aggregate method. */
  supplementalRate(year: TaxYear): number | null;
  /** Leave programs withheld from employees. `inputs` lets a program depend on e.g. employer size. */
  leavePrograms(year: TaxYear, inputs?: Record<string, StateInputValue>): LeaveProgramData[];
  /** Local taxes for the period (city, county, school district, transit). Omit when the state has none. */
  localTaxes?(ctx: StateContext): LocalWithholding[];
  /** Metadata of every data file this module reads for the year (for sources and "verified" stamps). */
  meta(year: TaxYear): DataMeta[];
}

export function num(v: StateInputValue | undefined, fallback = 0): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
}
