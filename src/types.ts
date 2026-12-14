/** Shared types for the payroll engine. Every number the engine uses comes from a data file. */

export type TaxYear = 2026 | 2027;
export const TAX_YEARS: readonly TaxYear[] = [2027, 2026] as const;
export const DEFAULT_TAX_YEAR: TaxYear = 2027;

/** Federal filing status as used by Pub 15-T. MFS withholds as Single. */
export type FilingStatus = 'single' | 'mfj' | 'hoh';

export type PayFrequency =
  | 'daily'
  | 'weekly'
  | 'biweekly'
  | 'semimonthly'
  | 'monthly'
  | 'quarterly'
  | 'semiannual'
  | 'annual';

export type DataStatus = 'verified' | 'aggregator-only' | 'pending';

export interface SourceRef {
  title: string;
  url: string;
  /** Revision or publication date of the source document, as printed on it. */
  revision?: string;
  /** 'official' = issued by the agency that sets the rule; 'secondary' = aggregator or press. */
  kind: 'official' | 'secondary';
}

/** Metadata every data file carries. Pages read these fields; nothing is hand-typed. */
export interface DataMeta {
  jurisdiction: string;
  topic: string;
  tax_year: number | null;
  effective_from: string | null;
  effective_to: string | null;
  source_urls: SourceRef[];
  source_revision: string;
  /** ISO date the figures were last checked against the sources. Changes only when data or tests change. */
  verified_on: string;
  verified_by: string;
  /** Credentialed reviewer sign-off. null until a CPA/EA/CPP has reviewed this file. */
  reviewed_by: string | null;
  reviewed_on: string | null;
  notes: string;
  status: DataStatus;
}

export interface DataFile<T> {
  meta: DataMeta;
  data: T;
}

/** One row of a percentage-method or rate table, as printed by the agency. */
export interface RateRow {
  /** "If the amount is at least" */
  over: number;
  /** "Tentative amount to withhold" / base tax at `over`. */
  base: number;
  /** Marginal rate as a decimal (0.22 = 22%). */
  rate: number;
}

export type RateTable = RateRow[];

export interface Line {
  key: string;
  label: string;
  /** Amount for the paycheck being modelled. */
  perPeriod: number;
  /** Amount for the full year at this pay pattern. */
  annual: number;
  note?: string;
}
