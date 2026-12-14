/**
 * Time card engine.
 *
 * - Per-day rows with in/out punches and any number of paid or unpaid breaks.
 * - Overnight shifts (out earlier than in) roll over midnight and count on the start day.
 * - Optional punch rounding to the nearest 5, 6 or 15 minutes (29 CFR 785.48(b)).
 * - Overtime always per workweek: the sheet is split into consecutive 7-day workweeks
 *   starting on its first row, even on biweekly or semi-monthly sheets.
 * - Overtime rules come from data/overtime-rules/*.json.
 */
import { cents } from '../money';
import { parseHHMM } from './time';
import usRule from '../../data/overtime-rules/us.json';
import caRule from '../../data/overtime-rules/ca.json';
import akRule from '../../data/overtime-rules/ak.json';
import nvRule from '../../data/overtime-rules/nv.json';
import coRule from '../../data/overtime-rules/co.json';

export type RoundingIncrement = 0 | 5 | 6 | 15;
export type OvertimeRuleId = 'federal' | 'CA' | 'AK' | 'NV' | 'CO';

export interface OvertimeRuleData {
  weekly_overtime_after_hours: number;
  daily_overtime_after_hours: number | null;
  daily_double_time_after_hours: number | null;
  seventh_day_rule: boolean;
}

export const OVERTIME_RULES = {
  federal: usRule,
  CA: caRule,
  AK: akRule,
  NV: nvRule,
  CO: coRule,
} as const;

export const OVERTIME_RULE_LABELS: Record<OvertimeRuleId, string> = {
  federal: 'Federal (over 40 hours a week)',
  CA: 'California (daily, double time, 7th day)',
  AK: 'Alaska (over 8 a day, employers with 4+ staff)',
  NV: 'Nevada (over 8 a day, lower-paid workers)',
  CO: 'Colorado (over 12 a day)',
};

export interface BreakInput {
  minutes: number;
  paid: boolean;
}

export interface DayInput {
  label?: string;
  in?: string;
  out?: string;
  breaks?: BreakInput[];
}

export interface TimecardInput {
  days: DayInput[];
  rounding?: RoundingIncrement;
  rule?: OvertimeRuleId;
  /** Hourly rate. Optional: without it no pay is calculated. */
  rate?: number;
  /**
   * Hours already worked in the first workweek before this sheet starts
   * (e.g. a semi-monthly period that begins mid-week). Counts toward that week's 40.
   */
  carryInHours?: number;
  /** Alaska: daily overtime applies only to employers with 4 or more employees. */
  akEmployerHas4Plus?: boolean;
  /** Nevada: daily overtime applies only if the rate is under 1.5× the state minimum wage. */
  nvRateBelowThreshold?: boolean;
}

export interface DayResult {
  label: string;
  /** Rounded punches, minutes after midnight (null if the day is empty). */
  inMinutes: number | null;
  outMinutes: number | null;
  overnight: boolean;
  workedMinutes: number;
  unpaidBreakMinutes: number;
  paidBreakMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  doubleTimeMinutes: number;
  warnings: string[];
}

export interface WeekResult {
  index: number;
  dayIndexes: number[];
  totalMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  doubleTimeMinutes: number;
  /** Hours over 40 in the week under the FLSA alone (what the federal overtime deduction counts). */
  flsaOvertimeMinutes: number;
  partial: boolean;
}

export interface TimecardResult {
  days: DayResult[];
  weeks: WeekResult[];
  totalMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  doubleTimeMinutes: number;
  flsaOvertimeMinutes: number;
  pay: null | {
    rate: number;
    regularPay: number;
    overtimePay: number;
    doubleTimePay: number;
    gross: number;
    /** The extra over straight time: 0.5× on 1.5× hours plus 1× on 2× hours. */
    overtimePremium: number;
    /** The FLSA-required "half" on weekly hours over 40 only. Used by the no-tax-on-overtime estimate. */
    flsaPremium: number;
  };
  warnings: string[];
}

export function roundPunch(minutes: number, increment: RoundingIncrement): number {
  if (!increment) return minutes;
  return Math.round(minutes / increment) * increment;
}

function ruleData(rule: OvertimeRuleId, input: TimecardInput): OvertimeRuleData {
  const base = OVERTIME_RULES[rule].data as OvertimeRuleData;
  if (rule === 'AK' && input.akEmployerHas4Plus === false) {
    return { ...base, daily_overtime_after_hours: null };
  }
  if (rule === 'NV' && !input.nvRateBelowThreshold) {
    return { ...base, daily_overtime_after_hours: null };
  }
  return base;
}

function computeDay(day: DayInput, index: number, rounding: RoundingIncrement): DayResult {
  const label = day.label ?? `Day ${index + 1}`;
  const warnings: string[] = [];
  const rawIn = parseHHMM(day.in);
  const rawOut = parseHHMM(day.out);
  const breaks = (day.breaks ?? []).filter((b) => Number.isFinite(b.minutes) && b.minutes > 0);
  const empty: DayResult = {
    label,
    inMinutes: null,
    outMinutes: null,
    overnight: false,
    workedMinutes: 0,
    unpaidBreakMinutes: 0,
    paidBreakMinutes: 0,
    regularMinutes: 0,
    overtimeMinutes: 0,
    doubleTimeMinutes: 0,
    warnings,
  };
  if (rawIn === null && rawOut === null) return empty;
  if (rawIn === null || rawOut === null) {
    warnings.push(`${label}: enter both a start and an end time.`);
    return empty;
  }
  const inM = roundPunch(rawIn, rounding);
  let outM = roundPunch(rawOut, rounding);
  let overnight = false;
  if (outM <= inM) {
    outM += 1440;
    overnight = true;
  }
  const span = outM - inM;
  let unpaid = 0;
  let paid = 0;
  for (const b of breaks) {
    if (b.paid) paid += b.minutes;
    else {
      unpaid += b.minutes;
      if (b.minutes < 20) {
        warnings.push(
          `${label}: a ${b.minutes}-minute break is marked unpaid. Federal rules treat rest breaks of about 5–20 minutes as paid work time (29 CFR 785.18).`,
        );
      }
    }
  }
  if (unpaid + paid > span) {
    warnings.push(`${label}: breaks add up to more than the shift.`);
  }
  const worked = Math.max(0, span - unpaid);
  if (worked > 24 * 60) warnings.push(`${label}: more than 24 hours worked; check the times.`);
  return {
    ...empty,
    inMinutes: inM,
    outMinutes: outM % 1440,
    overnight,
    workedMinutes: worked,
    unpaidBreakMinutes: unpaid,
    paidBreakMinutes: paid,
  };
}

export function calculateTimecard(input: TimecardInput): TimecardResult {
  const rounding = input.rounding ?? 0;
  const ruleId = input.rule ?? 'federal';
  const rule = ruleData(ruleId, input);
  const days = input.days.map((d, i) => computeDay(d, i, rounding));
  const warnings = days.flatMap((d) => d.warnings);

  const weeklyLimit = rule.weekly_overtime_after_hours * 60;
  const dailyOT = rule.daily_overtime_after_hours === null ? null : rule.daily_overtime_after_hours * 60;
  const dailyDT = rule.daily_double_time_after_hours === null ? null : rule.daily_double_time_after_hours * 60;

  const weeks: WeekResult[] = [];
  for (let start = 0, w = 0; start < days.length; start += 7, w++) {
    const idx = Array.from({ length: Math.min(7, days.length - start) }, (_, k) => start + k);
    const partial = idx.length < 7;
    const carry = w === 0 ? Math.max(0, Math.round((input.carryInHours ?? 0) * 60)) : 0;
    const workedAllSeven = !partial && idx.every((i) => days[i]!.workedMinutes > 0);
    let weekRegular = carry; // regular minutes accumulated toward the weekly limit
    let weekTotal = carry;
    const wk: WeekResult = {
      index: w,
      dayIndexes: idx,
      totalMinutes: 0,
      regularMinutes: 0,
      overtimeMinutes: 0,
      doubleTimeMinutes: 0,
      flsaOvertimeMinutes: 0,
      partial,
    };
    idx.forEach((i, pos) => {
      const d = days[i]!;
      const h = d.workedMinutes;
      let reg = h;
      let ot = 0;
      let dt = 0;
      if (rule.seventh_day_rule && workedAllSeven && pos === 6) {
        // 7th consecutive day: first 8 hours at 1.5×, the rest at 2×.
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
      // Weekly overtime: regular hours past the weekly limit become 1.5×. Daily overtime
      // hours are not counted again (no pyramiding).
      const room = Math.max(0, weeklyLimit - weekRegular);
      const weeklyOT = Math.max(0, reg - room);
      reg -= weeklyOT;
      ot += weeklyOT;
      weekRegular += reg;
      weekTotal += h;
      d.regularMinutes = reg;
      d.overtimeMinutes = ot;
      d.doubleTimeMinutes = dt;
      wk.totalMinutes += h;
      wk.regularMinutes += reg;
      wk.overtimeMinutes += ot;
      wk.doubleTimeMinutes += dt;
    });
    // FLSA view: hours over 40 in the workweek, counting carry-in hours, but only
    // hours on this sheet can be paid on it.
    wk.flsaOvertimeMinutes = Math.min(wk.totalMinutes, Math.max(0, weekTotal - 40 * 60));
    if (partial && days.length > 7) {
      warnings.push(
        `Workweek ${w + 1} has only ${idx.length} day(s) on this sheet. Overtime for a workweek that spans two pay periods also depends on hours in the other period; enter them as "hours already worked" if needed.`,
      );
    }
    weeks.push(wk);
  }

  const sum = (k: keyof WeekResult) => weeks.reduce((a, w) => a + (w[k] as number), 0);
  const totalMinutes = sum('totalMinutes');
  const regularMinutes = sum('regularMinutes');
  const overtimeMinutes = sum('overtimeMinutes');
  const doubleTimeMinutes = sum('doubleTimeMinutes');
  const flsaOvertimeMinutes = sum('flsaOvertimeMinutes');

  let pay: TimecardResult['pay'] = null;
  const rate = input.rate;
  if (rate !== undefined && Number.isFinite(rate) && rate > 0) {
    const regularPay = cents((regularMinutes / 60) * rate);
    const overtimePay = cents((overtimeMinutes / 60) * rate * 1.5);
    const doubleTimePay = cents((doubleTimeMinutes / 60) * rate * 2);
    pay = {
      rate,
      regularPay,
      overtimePay,
      doubleTimePay,
      gross: cents(regularPay + overtimePay + doubleTimePay),
      overtimePremium: cents((overtimeMinutes / 60) * rate * 0.5 + (doubleTimeMinutes / 60) * rate),
      flsaPremium: cents((flsaOvertimeMinutes / 60) * rate * 0.5),
    };
  }

  return {
    days,
    weeks,
    totalMinutes,
    regularMinutes,
    overtimeMinutes,
    doubleTimeMinutes,
    flsaOvertimeMinutes,
    pay,
    warnings,
  };
}
