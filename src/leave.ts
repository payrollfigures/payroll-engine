/** State disability / paid-leave payroll deductions (SDI, TDI, PFL, PFML, WA Cares…). */
import { cents, clamp0 } from './money';

export interface LeaveProgramData {
  /** Name shown on the pay stub line, e.g. "CA SDI". */
  short_name: string;
  name: string;
  /** Total contribution rate (all shares). */
  total_rate: number;
  /** Share of the total the employee pays (0–1), or a fixed employee rate via employee_rate. */
  employee_rate: number;
  /** Annual wage cap, or null when there is none. */
  wage_cap: number | null;
}

export function leaveForPeriod(p: LeaveProgramData, wages: number, ytdBefore = 0): number {
  const room = p.wage_cap === null ? Infinity : clamp0(p.wage_cap - ytdBefore);
  return cents(Math.min(wages, room) * p.employee_rate);
}

export function leaveAnnual(p: LeaveProgramData, annualWages: number): number {
  return leaveForPeriod(p, annualWages, 0);
}
