/**
 * Overtime calculator (/overtime-calculator).
 *
 * - Splits a workweek into regular, overtime (1.5×) and double-time (2×) hours, either from a
 *   weekly total, from hours entered by type, or day by day under a state preset
 *   (data/overtime-rules/*.json, the same rules the time card engine uses).
 * - Pays them on the FLSA regular rate: straight time + nondiscretionary bonus + shift pay,
 *   divided by all hours worked (DOL Fact Sheet #56C). Rounded to cents at each step,
 *   as in the DOL worked examples.
 * - Reports the FLSA-required premium on its own: ½ × regular rate × hours over 40 in the
 *   workweek. That is the figure the no-tax-on-overtime deduction counts.
 */
import { cents } from '../money';
import { FLSA_OVERTIME } from '../rules';
import { OVERTIME_RULES, type OvertimeRuleData, type OvertimeRuleId } from '../timecard/timecard';

export interface HoursSplit {
  total: number;
  regular: number;
  overtime: number;
  doubleTime: number;
  /** Hours over the FLSA weekly threshold (what federal law alone requires overtime for). */
  flsaOvertime: number;
  /** Day-by-day split, when the hours were entered per day. */
  days?: { hours: number; regular: number; overtime: number; doubleTime: number }[];
}

const toMin = (h: number) => Math.max(0, Math.round((Number.isFinite(h) ? h : 0) * 60));
const toH = (m: number) => m / 60;

/** Weekly total under the federal rule: everything over the threshold is overtime. */
export function splitWeeklyHours(totalHours: number, threshold = FLSA_OVERTIME.data.weekly_threshold_hours): HoursSplit {
  const t = toMin(totalHours);
  const lim = threshold * 60;
  const ot = Math.max(0, t - lim);
  return { total: toH(t), regular: toH(t - ot), overtime: toH(ot), doubleTime: 0, flsaOvertime: toH(ot) };
}

/**
 * Hours already sorted by type (for example from a pay stub). The entry is assumed to be one
 * workweek; the FLSA overtime hours are the hours over the weekly threshold, but never more than
 * the overtime and double-time hours entered.
 */
export function splitManualHours(regular: number, overtime: number, doubleTime: number): HoursSplit {
  const r = toMin(regular);
  const o = toMin(overtime);
  const d = toMin(doubleTime);
  const lim = FLSA_OVERTIME.data.weekly_threshold_hours * 60;
  const flsa = Math.min(o + d, Math.max(0, r + o + d - lim));
  return { total: toH(r + o + d), regular: toH(r), overtime: toH(o), doubleTime: toH(d), flsaOvertime: toH(flsa) };
}

export interface DailyOptions {
  /** Alaska: daily overtime applies only to employers with 4 or more employees. */
  akEmployerHas4Plus?: boolean;
  /** Nevada: daily overtime applies only below 1.5× the state minimum wage. */
  nvRateBelowThreshold?: boolean;
}

function ruleFor(rule: OvertimeRuleId, opts: DailyOptions): OvertimeRuleData {
  const base = OVERTIME_RULES[rule].data as OvertimeRuleData;
  if (rule === 'AK' && opts.akEmployerHas4Plus === false) return { ...base, daily_overtime_after_hours: null };
  if (rule === 'NV' && !opts.nvRateBelowThreshold) return { ...base, daily_overtime_after_hours: null };
  return base;
}

/**
 * One workweek entered day by day (up to 7 days, in workweek order), split under a state preset.
 * Same order of operations as the time card engine: 7th-consecutive-day rule (CA), then daily
 * overtime and double time, then weekly overtime on the regular hours that remain (no pyramiding).
 */
export function splitDailyHours(hours: number[], rule: OvertimeRuleId = 'federal', opts: DailyOptions = {}): HoursSplit {
  const r = ruleFor(rule, opts);
  const days = hours.slice(0, 7).map(toMin);
  const weeklyLimit = r.weekly_overtime_after_hours * 60;
  const dailyOT = r.daily_overtime_after_hours === null ? null : r.daily_overtime_after_hours * 60;
  const dailyDT = r.daily_double_time_after_hours === null ? null : r.daily_double_time_after_hours * 60;
  const allSeven = days.length === 7 && days.every((m) => m > 0);
  let weekRegular = 0;
  const out = days.map((h, pos) => {
    let reg = h;
    let ot = 0;
    let dt = 0;
    if (r.seventh_day_rule && allSeven && pos === 6) {
      ot = Math.min(h, 8 * 60);
      dt = Math.max(0, h - 8 * 60);
      reg = 0;
    } else if (dailyOT !== null) {
      reg = Math.min(h, dailyOT);
      if (dailyDT !== null) {
        ot = Math.max(0, Math.min(h, dailyDT) - dailyOT);
        dt = Math.max(0, h - dailyDT);
      } else {
        ot = h - reg;
      }
    }
    const room = Math.max(0, weeklyLimit - weekRegular);
    const weekly = Math.max(0, reg - room);
    reg -= weekly;
    ot += weekly;
    weekRegular += reg;
    return { h, reg, ot, dt };
  });
  const sum = (k: 'h' | 'reg' | 'ot' | 'dt') => out.reduce((a, d) => a + d[k], 0);
  const total = sum('h');
  const flsa = Math.max(0, total - FLSA_OVERTIME.data.weekly_threshold_hours * 60);
  return {
    total: toH(total),
    regular: toH(sum('reg')),
    overtime: toH(sum('ot')),
    doubleTime: toH(sum('dt')),
    flsaOvertime: toH(flsa),
    days: out.map((d) => ({ hours: toH(d.h), regular: toH(d.reg), overtime: toH(d.ot), doubleTime: toH(d.dt) })),
  };
}

export interface OvertimePayInput {
  rate: number;
  split: HoursSplit;
  /** Nondiscretionary bonus earned in the workweek (attendance, production, safety…). */
  bonus?: number;
  /** Shift differential or other premium pay earned in the workweek, in dollars. */
  shiftPay?: number;
  /** Overtime multiplier. Default: FLSA 1.5. */
  overtimeMultiplier?: number;
  doubleTimeMultiplier?: number;
}

export interface OvertimePayResult {
  rate: number;
  /** Regular rate for the week: (straight time + bonus + shift pay) ÷ hours worked. */
  regularRate: number;
  timeAndAHalfRate: number;
  doubleTimeRate: number;
  overtimeMultiplier: number;
  doubleTimeMultiplier: number;
  /** Regular hours × base rate. */
  regularPay: number;
  /** Overtime hours × base rate × multiplier. */
  overtimePay: number;
  doubleTimePay: number;
  bonus: number;
  shiftPay: number;
  /** Extra overtime owed because the bonus and shift pay raise the regular rate. */
  overtimeOnExtras: number;
  /** Straight time for every hour at the base rate (DOL method, step 1). */
  straightTimePay: number;
  gross: number;
  /** Everything above straight time on overtime and double-time hours, at the regular rate. */
  overtimePremium: number;
  /** FLSA-required "half" on hours over 40 only (feeds the no-tax-on-overtime deduction). */
  flsaPremium: number;
}

export function overtimePay(input: OvertimePayInput): OvertimePayResult {
  const rate = Math.max(0, input.rate || 0);
  const { split } = input;
  const flsaMult = FLSA_OVERTIME.data.overtime_multiplier;
  const otMult = input.overtimeMultiplier && input.overtimeMultiplier > 0 ? input.overtimeMultiplier : flsaMult;
  const dtMult = input.doubleTimeMultiplier && input.doubleTimeMultiplier > 0 ? input.doubleTimeMultiplier : 2;
  const bonus = cents(Math.max(0, input.bonus ?? 0));
  const shiftPay = cents(Math.max(0, input.shiftPay ?? 0));
  const straightTimePay = cents(rate * split.total);
  const extras = cents(bonus + shiftPay);
  // With no extras the regular rate is the base rate. With extras, the DOL rounds it to cents.
  const regularRate = extras > 0 && split.total > 0 ? cents((straightTimePay + extras) / split.total) : rate;
  const regularPay = cents(split.regular * rate);
  const overtimePayAmt = cents(split.overtime * rate * otMult);
  const doubleTimePay = cents(split.doubleTime * rate * dtMult);
  let gross: number;
  let overtimeOnExtras = 0;
  if (extras > 0) {
    const otPremium = cents(regularRate * (otMult - 1) * split.overtime);
    const dtPremium = cents(regularRate * (dtMult - 1) * split.doubleTime);
    gross = cents(straightTimePay + extras + otPremium + dtPremium);
    overtimeOnExtras = cents(gross - regularPay - overtimePayAmt - doubleTimePay - extras);
  } else {
    gross = cents(regularPay + overtimePayAmt + doubleTimePay);
  }
  return {
    rate,
    regularRate,
    timeAndAHalfRate: cents(regularRate * otMult),
    doubleTimeRate: cents(regularRate * dtMult),
    overtimeMultiplier: otMult,
    doubleTimeMultiplier: dtMult,
    regularPay,
    overtimePay: overtimePayAmt,
    doubleTimePay,
    bonus,
    shiftPay,
    overtimeOnExtras,
    straightTimePay,
    gross,
    overtimePremium: cents(gross - extras - straightTimePay),
    flsaPremium: cents(regularRate * (flsaMult - 1) * split.flsaOvertime),
  };
}
