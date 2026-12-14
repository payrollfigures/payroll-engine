/** Non-tax rule data used by the guides (hours definitions, FLSA overtime). Read-only facts with sources. */
import fullTime from '../data/rules/full-time.json';
import flsaOvertime from '../data/rules/flsa-overtime.json';
import type { DataFile } from './types';

export interface FullTimeRules {
  aca_weekly_hours: number;
  aca_monthly_hours: number;
  aca_fte_divisor_monthly: number;
  aca_fte_cap_per_employee_monthly: number;
  aca_ale_threshold_employees: number;
  bls_full_time_weekly_hours: number;
  flsa_defines_full_time: boolean;
}

export interface FlsaOvertimeRules {
  overtime_multiplier: number;
  weekly_threshold_hours: number;
  workweek_hours: number;
  requires_daily_overtime: boolean;
  requires_weekend_holiday_premium: boolean;
  dol_example_a: { rate: number; bonus: number; hours: number; regular_rate: number; overtime_due: number; total: number };
}

export const FULL_TIME_RULES = fullTime as DataFile<FullTimeRules>;
export const FLSA_OVERTIME = flsaOvertime as DataFile<FlsaOvertimeRules>;

import changes2027 from '../data/changes/2027.json';
import type { SourceRef } from './types';

export interface ChangeRowData {
  code: string;
  name: string;
  income_tax: 'none' | 'flat' | 'graduated';
  income_tax_change: string | null;
  /** null when no official page could be read for the rate. */
  top_rate_2026: number | null;
  top_rate_2027: number | null;
  min_wage_2026: number;
  min_wage_2027: number;
  min_wage_note: string | null;
  leave_program_change: string | null;
  local_tax_change: string | null;
  status: 'verified' | 'pending';
  sources: SourceRef[];
}

/** One row per state and DC: what changes on paychecks in 2027 (guides/payroll-tax-changes). */
export const CHANGES_2027 = changes2027 as DataFile<ChangeRowData[]>;
