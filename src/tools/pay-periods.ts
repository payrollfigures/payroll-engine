/**
 * Pay calendar arithmetic: paydays in a calendar year for weekly, biweekly, semi-monthly and
 * monthly schedules, plus weekday and work-hour counts. Pure date logic on ISO dates (UTC),
 * no holidays: federal holidays are not modelled.
 */

export type PayCalendarFrequency = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly';

/** What to do when a fixed-date payday (semi-monthly, monthly) lands on a Saturday or Sunday. */
export type WeekendRule = 'before' | 'after' | 'none';

export interface PayCalendarInput {
  year: number;
  frequency: PayCalendarFrequency;
  /**
   * Weekly and biweekly: any known payday (ISO yyyy-mm-dd), in or near the year. The calendar steps
   * forward and back from it. Monthly: the day of the month is taken from it (the last day of a
   * month means "last day"). Ignored for semi-monthly.
   */
  anchor: string;
  /** Semi-monthly pay dates: the 15th and the last day (default), or the 1st and the 15th. */
  semimonthly?: '15-last' | '1-15';
  /** Weekend rule for semi-monthly and monthly paydays. Default: the Friday before. */
  weekendRule?: WeekendRule;
}

export interface Payday {
  /** Date the pay arrives (ISO). */
  date: string;
  /** The scheduled date before any weekend move (ISO). Equal to `date` when not moved. */
  scheduled: string;
  moved: boolean;
  /**
   * 0-based month of `date`. Every payday listed falls inside the requested year: a fixed-date
   * payday moved across New Year counts in the year the money arrives (see `scheduled`).
   */
  month: number;
}

export interface PayCalendar {
  year: number;
  frequency: PayCalendarFrequency;
  paydays: Payday[];
  count: number;
  /** The usual number of paydays a year for this frequency (52, 26, 24 or 12). */
  usualCount: number;
  /** Paydays in each month (12 numbers), counted by the date the pay arrives. Sums to `count`. */
  byMonth: number[];
  /** Months (0-based) with more paydays than usual: 3 on a biweekly schedule, 5 on a weekly one. */
  extraMonths: number[];
}

const DAY_MS = 86_400_000;
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const USUAL: Record<PayCalendarFrequency, number> = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 };

/** Days since 1970-01-01 for an ISO date; NaN if the string is not a valid date. */
export function dayNumber(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return NaN;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  const back = new Date(ms);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return NaN;
  return ms / DAY_MS;
}

export function isoFromDay(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(day: number): number {
  return new Date(day * DAY_MS).getUTCDay();
}

export function daysInMonth(year: number, month0: number): number {
  return new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
}

function ymd(year: number, month0: number, dom: number): number {
  return Date.UTC(year, month0, dom) / DAY_MS;
}

function monthOf(day: number): { y: number; m: number } {
  const d = new Date(day * DAY_MS);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
}

/** Move a weekend date to the Friday before, the Monday after, or leave it. */
export function adjustForWeekend(day: number, rule: WeekendRule): number {
  const wd = weekdayOf(day);
  if (rule === 'none' || (wd !== 0 && wd !== 6)) return day;
  if (rule === 'before') return day - (wd === 6 ? 1 : 2);
  return day + (wd === 6 ? 2 : 1);
}

function fixedDay(year: number, month0: number, dom: number | 'last'): number {
  const last = daysInMonth(year, month0);
  return ymd(year, month0, dom === 'last' ? last : Math.min(dom, last));
}

/** Every payday in `year` for the schedule. Returns an empty calendar if the anchor date is invalid. */
export function payCalendar(input: PayCalendarInput): PayCalendar {
  const { year, frequency } = input;
  const rule = input.weekendRule ?? 'before';
  const start = ymd(year, 0, 1);
  const end = ymd(year, 11, 31);
  const scheduled: number[] = [];
  const anchor = dayNumber(input.anchor);

  if (frequency === 'weekly' || frequency === 'biweekly') {
    if (Number.isFinite(anchor)) {
      const step = frequency === 'weekly' ? 7 : 14;
      // First payday on or after 1 January that is a whole number of steps from the anchor.
      const offset = (((anchor - start) % step) + step) % step;
      for (let d = start + offset; d <= end; d += step) scheduled.push(d);
    }
  } else {
    // Fixed dates: December of the year before through January of the year after, because a
    // weekend move can carry a payday across New Year (Sat 1 Jan 2028 is paid Fri 31 Dec 2027).
    // Only paydays whose money arrives inside the year are kept below.
    let pair: (number | 'last')[];
    if (frequency === 'semimonthly') pair = input.semimonthly === '1-15' ? [1, 15] : [15, 'last'];
    else {
      let dom: number | 'last' = 'last';
      if (Number.isFinite(anchor)) {
        const a = new Date(anchor * DAY_MS);
        const d = a.getUTCDate();
        dom = d === daysInMonth(a.getUTCFullYear(), a.getUTCMonth()) ? 'last' : d;
      }
      pair = [dom];
    }
    for (let m = -1; m <= 12; m++) {
      const y = year + Math.floor(m / 12);
      const mm = ((m % 12) + 12) % 12;
      for (const dom of pair) scheduled.push(fixedDay(y, mm, dom));
    }
  }

  const fixedDates = frequency === 'semimonthly' || frequency === 'monthly';
  const paydays: Payday[] = scheduled
    .map((s) => {
      const d = fixedDates ? adjustForWeekend(s, rule) : s;
      const mo = monthOf(d);
      return { date: isoFromDay(d), scheduled: isoFromDay(s), moved: d !== s, month: mo.y === year ? mo.m : mo.y < year ? -1 : 12 };
    })
    .filter((p) => p.month >= 0 && p.month < 12);

  const byMonth = Array.from({ length: 12 }, () => 0);
  for (const p of paydays) if (p.month >= 0 && p.month < 12) byMonth[p.month]! += 1;
  const typical = frequency === 'biweekly' ? 2 : frequency === 'weekly' ? 4 : frequency === 'semimonthly' ? 2 : 1;
  const extraMonths = byMonth.flatMap((n, i) => (n > typical ? [i] : []));

  return { year, frequency, paydays, count: paydays.length, usualCount: USUAL[frequency], byMonth, extraMonths };
}

/** Monday-to-Friday days in a year (no holidays removed). */
export function weekdaysInYear(year: number): number {
  return weekdaysByMonth(year).reduce((a, n) => a + n, 0);
}

/** Monday-to-Friday days in each month of a year. */
export function weekdaysByMonth(year: number): number[] {
  return Array.from({ length: 12 }, (_, m) => {
    let n = 0;
    const last = daysInMonth(year, m);
    for (let d = 1; d <= last; d++) {
      const wd = weekdayOf(ymd(year, m, d));
      if (wd !== 0 && wd !== 6) n++;
    }
    return n;
  });
}

export function daysInYear(year: number): number {
  return ymd(year + 1, 0, 1) - ymd(year, 0, 1);
}

/** Weekday of 1 January (0 = Sunday). */
export function firstWeekday(year: number): number {
  return weekdayOf(ymd(year, 0, 1));
}

/** Work hours in a year: weekdays × hours a day (8 by default). No holidays or leave removed. */
export function workHoursInYear(year: number, hoursPerDay = 8): number {
  return weekdaysInYear(year) * hoursPerDay;
}

/** All dates in `year` that fall on a given weekday (0 = Sunday), as ISO strings. */
export function datesOnWeekday(year: number, weekday: number): string[] {
  const start = ymd(year, 0, 1);
  const end = ymd(year, 11, 31);
  const out: string[] = [];
  for (let d = start + ((weekday - weekdayOf(start) + 7) % 7); d <= end; d += 7) out.push(isoFromDay(d));
  return out;
}

/** Long US date, e.g. "Fri, Jan 1, 2027". */
export function formatPayday(iso: string, style: 'short' | 'long' = 'short'): string {
  const day = dayNumber(iso);
  if (!Number.isFinite(day)) return iso;
  return new Date(day * DAY_MS).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: style === 'long' ? 'long' : 'short',
    month: style === 'long' ? 'long' : 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
