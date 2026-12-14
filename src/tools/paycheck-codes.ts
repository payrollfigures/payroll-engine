/**
 * Pay stub code helpers for the /paycheck-codes pages: one paycheck's FICA lines
 * (Social Security / OASDI, Medicare, Additional Medicare) with year-to-date wages,
 * where in the year Social Security stops and Additional Medicare starts, and
 * federal income tax withholding (FIT / FITW) for one paycheck.
 * Pure functions: no DOM, no I/O.
 */
import type { FicaData } from '../fica';
import { worksheet1A, type FederalData } from '../federal/worksheet1a';
import { clamp0, PERIODS_PER_YEAR } from '../money';
import type { FilingStatus, PayFrequency } from '../types';

/**
 * Cents, with exact half-cents rounded up. The shared money.ts cents() can round a half-cent down
 * when floating point lands a hair below it (602.50 × 6.2% = 37.355 → 37.35), so this rounds in
 * whole millionths first. Exact for any amount under about $9 billion.
 */
export function centsHalfUp(n: number): number {
  const r = Math.round(Math.round(Math.abs(n) * 1e6) / 1e4) / 100;
  return n < 0 && r !== 0 ? -r : r;
}
const cents = centsHalfUp;

/** Employee FICA lines for wages paid after `ytdBefore` (same rules as fica.ts ficaForPeriod, half-cents up). */
function ficaLines(f: FicaData, wages: number, ytdBefore: number) {
  const ssWages = Math.min(wages, clamp0(f.social_security.wage_base - ytdBefore));
  const addlWages = clamp0(ytdBefore + wages - Math.max(f.additional_medicare.withholding_threshold, ytdBefore));
  return {
    ssWages,
    addlWages,
    socialSecurity: cents(ssWages * f.social_security.employee_rate),
    medicare: cents(wages * f.medicare.employee_rate),
    additionalMedicare: cents(addlWages * f.additional_medicare.employee_rate),
  };
}

export interface FicaPaycheck {
  /** OASDI / Social Security withheld this paycheck. */
  socialSecurity: number;
  /** Regular Medicare (MED / MEDFICA) withheld this paycheck. */
  medicare: number;
  /** Additional Medicare withheld this paycheck. */
  additionalMedicare: number;
  total: number;
  /** Wages taxed for Social Security this paycheck. */
  ssWages: number;
  /** Wages taxed for Additional Medicare this paycheck. */
  addlWages: number;
  /** Social Security wage room left after this paycheck. */
  ssRoomAfter: number;
  ytdAfter: number;
  /** The wage base was reached before this paycheck: no Social Security at all. */
  ssStopped: boolean;
  /** The wage base is reached during this paycheck: only part is taxed. */
  ssPartial: boolean;
}

/** FICA lines for one paycheck, given FICA wages paid earlier in the year. */
export function ficaPaycheck(f: FicaData, wages: number, ytdBefore = 0): FicaPaycheck {
  const w = clamp0(wages);
  const ytd = clamp0(ytdBefore);
  const r = ficaLines(f, w, ytd);
  const base = f.social_security.wage_base;
  return {
    socialSecurity: r.socialSecurity,
    medicare: r.medicare,
    additionalMedicare: r.additionalMedicare,
    total: cents(r.socialSecurity + r.medicare + r.additionalMedicare),
    ssWages: cents(r.ssWages),
    addlWages: cents(r.addlWages),
    ssRoomAfter: cents(clamp0(base - ytd - w)),
    ytdAfter: cents(ytd + w),
    ssStopped: ytd >= base,
    ssPartial: ytd < base && ytd + w > base,
  };
}

/**
 * The last paycheck of the year (1-based) that has any Social Security withheld, when every
 * paycheck is the same size. null if the wage base is never reached within the year.
 */
export function lastSocialSecurityPaycheck(f: FicaData, wagesPerPaycheck: number, periods: number): number | null {
  const w = cents(wagesPerPaycheck);
  if (w <= 0) return null;
  if (w * periods <= f.social_security.wage_base) return null;
  return Math.ceil(f.social_security.wage_base / w - 1e-9);
}

/** The first paycheck (1-based) with Additional Medicare withheld, or null if wages never pass the threshold. */
export function firstAdditionalMedicarePaycheck(f: FicaData, wagesPerPaycheck: number, periods: number): number | null {
  const w = cents(wagesPerPaycheck);
  if (w <= 0) return null;
  const k = Math.floor(f.additional_medicare.withholding_threshold / w + 1e-9) + 1;
  return k <= periods ? k : null;
}

export interface FicaScheduleRow {
  paycheck: number;
  ytdBefore: number;
  socialSecurity: number;
  medicare: number;
  additionalMedicare: number;
}

/**
 * Paycheck-by-paycheck FICA for a year of equal paychecks. Each paycheck is rounded to whole cents,
 * as it would be on a real stub. Each amount is the change in the year-to-date tax rounded to cents
 * (the cumulative method), so the rows add up exactly to the annual figures; a row can differ from
 * ficaPaycheck() by a cent.
 */
export function ficaYearSchedule(f: FicaData, wagesPerPaycheck: number, periods: number): FicaScheduleRow[] {
  const w = cents(clamp0(wagesPerPaycheck));
  const cum = (ytd: number) => {
    const r = ficaLines(f, ytd, 0);
    return { ss: r.socialSecurity, med: r.medicare, addl: r.additionalMedicare };
  };
  const rows: FicaScheduleRow[] = [];
  for (let i = 0; i < periods; i++) {
    const before = cum(w * i);
    const after = cum(w * (i + 1));
    rows.push({
      paycheck: i + 1,
      ytdBefore: cents(w * i),
      socialSecurity: cents(after.ss - before.ss),
      medicare: cents(after.med - before.med),
      additionalMedicare: cents(after.addl - before.addl),
    });
  }
  return rows;
}

export interface FitInput {
  /** Gross pay this paycheck. */
  gross: number;
  /** Pre-tax deductions that lower federal taxable wages (traditional 401(k), HSA, Section 125). */
  pretax?: number;
  frequency: PayFrequency;
  filingStatus: FilingStatus;
  /** W-4 Step 2 box (multiple jobs). */
  step2?: boolean;
  /** W-4 Step 3 annual credits. */
  step3?: number;
  /** W-4 Step 4(c) extra withholding per paycheck. */
  step4c?: number;
}

export interface FitResult {
  fitWages: number;
  withholding: number;
  /** Withholding as a share of gross pay (0–1). */
  shareOfGross: number;
  periods: number;
  adjustedAnnualWage: number;
  steps: { label: string; value: number }[];
}

/** FIT / FITW for one paycheck: Pub 15-T Worksheet 1A with a 2020-or-later Form W-4. */
export function fitForPaycheck(fed: FederalData, input: FitInput): FitResult {
  const periods = PERIODS_PER_YEAR[input.frequency];
  const gross = clamp0(input.gross);
  const fitWages = clamp0(gross - clamp0(input.pretax ?? 0));
  const r = worksheet1A(
    fed,
    {
      form: '2020',
      filingStatus: input.filingStatus,
      step2: !!input.step2,
      step3: clamp0(input.step3 ?? 0),
      step4a: 0,
      step4b: 0,
      step4c: clamp0(input.step4c ?? 0),
    },
    fitWages,
    periods,
  );
  return {
    fitWages: cents(fitWages),
    withholding: r.withholding,
    shareOfGross: gross > 0 ? r.withholding / gross : 0,
    periods,
    adjustedAnnualWage: cents(r.adjustedAnnualWage),
    steps: r.steps,
  };
}
