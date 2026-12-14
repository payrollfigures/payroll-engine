/**
 * Bonus (supplemental wage) withholding: the federal flat-rate method and the aggregate method side
 * by side, plus a gross-up solver. Federal and state withholding come from calculatePaycheck, run once
 * for the regular paycheck and once with the bonus added; the bonus's share is the difference.
 * Social Security and Medicare on the bonus use the wages paid earlier in the year, so the wage base
 * and the Additional Medicare threshold are respected. Pure functions, no I/O.
 */
import { calculatePaycheck, type PaycheckInput, type PaycheckResult } from '../paycheck';
import { federalData, ficaData } from '../data';
import { ficaForPeriod } from '../fica';
import { cents, clamp0 } from '../money';
import { getStateModule } from '../state/registry';
import type { StateInputValue } from '../state/types';
import type { FilingStatus, PayFrequency, TaxYear } from '../types';

export type BonusMethod = 'flat' | 'aggregate';

export interface BonusInput {
  year: TaxYear;
  /** Gross bonus paid in this paycheck. */
  bonus: number;
  /** Gross regular pay in the same paycheck (0 if the bonus is paid on its own). */
  regularPay: number;
  frequency: PayFrequency;
  filingStatus: FilingStatus;
  /** W-4 Step 2 checkbox. */
  step2?: boolean;
  /** W-4 Step 3 credits (annual). */
  step3?: number;
  /** State code (one of the modelled states) or null for federal only. */
  state?: string | null;
  /** State certificate answers; missing ones take the state's defaults. */
  stateInputs?: Record<string, StateInputValue>;
  /** Wages (Social Security wages) paid earlier this year, before this paycheck, including earlier bonuses. */
  ytdWages?: number;
  /** Supplemental wages (bonuses, commissions) paid earlier this year. */
  ytdSupplemental?: number;
}

export interface BonusMethodResult {
  method: BonusMethod;
  federal: number;
  socialSecurity: number;
  medicare: number;
  additionalMedicare: number;
  /** State income tax on the bonus. */
  stateIncome: number;
  /** Local income taxes and state leave programs (PFML, SDI, FAMLI…) on the bonus. */
  stateOther: number;
  /** How the state part was withheld: its flat bonus rate, its regular method, or no state. */
  stateMethod: 'flat' | 'regular' | 'none';
  totalTaxes: number;
  /** Bonus after the taxes above. */
  net: number;
  /** totalTaxes ÷ bonus. */
  rate: number;
  /** Take-home pay for the whole paycheck (regular pay plus bonus). */
  paycheckNet: number;
}

export interface BonusResult {
  bonus: number;
  regular: { gross: number; net: number; federal: number };
  flat: BonusMethodResult;
  aggregate: BonusMethodResult;
  /** Federal flat rate and the rate over the threshold, from the federal data file. */
  federalFlatRate: number;
  federalOverRate: number;
  federalThreshold: number;
  /** The state's flat bonus rate, or null when the state withholds bonuses with its regular method. */
  stateFlatRate: number | null;
  stateName: string | null;
}

/** State inputs with every missing answer filled from the module's defaults. */
export function stateDefaults(year: TaxYear, code: string, given: Record<string, StateInputValue> = {}): Record<string, StateInputValue> {
  const mod = getStateModule(code);
  const out: Record<string, StateInputValue> = {};
  if (!mod) return out;
  for (const d of mod.inputs(year)) out[d.id] = given[d.id] ?? d.default;
  return out;
}

function baseInput(i: BonusInput): PaycheckInput {
  return {
    year: i.year,
    frequency: i.frequency,
    payType: 'salary',
    salary: clamp0(i.regularPay),
    salaryPer: 'period',
    w4: { form: '2020', filingStatus: i.filingStatus, step2: !!i.step2, step3: clamp0(i.step3 ?? 0), step4a: 0, step4b: 0, step4c: 0 },
    state: i.state && getStateModule(i.state) ? { code: i.state, inputs: stateDefaults(i.year, i.state, i.stateInputs) } : null,
  };
}

const line = (r: PaycheckResult, key: string) => r.lines.find((l) => l.key === key)?.perPeriod ?? 0;
const sumLines = (r: PaycheckResult, test: (k: string) => boolean) => r.lines.filter((l) => test(l.key)).reduce((a, l) => a + l.perPeriod, 0);
const isOther = (k: string) => k.startsWith('local_') || k.startsWith('leave_');

function methodResult(i: BonusInput, base: PaycheckResult, method: BonusMethod): BonusMethodResult {
  const fed = federalData(i.year).data;
  const fica = ficaData(i.year).data;
  const bonus = clamp0(i.bonus);
  const ytdSup = clamp0(i.ytdSupplemental ?? 0);
  const s = fed.supplemental;
  // Supplemental pay over the yearly threshold is withheld at the higher rate whatever the method (Pub 15 §7).
  const underCap = clamp0(Math.min(bonus, s.threshold - ytdSup));
  const overCap = bonus - underCap;
  const withAll = calculatePaycheck({ ...baseInput(i), supplemental: { amount: bonus, method } });

  let federal: number;
  if (method === 'flat') {
    // calculatePaycheck applies the flat rates as if no bonus had been paid earlier in the year; correct for that.
    const engineSup = cents(Math.min(bonus, s.threshold) * s.flat_rate + clamp0(bonus - s.threshold) * s.over_threshold_rate);
    const actualSup = cents(underCap * s.flat_rate + overCap * s.over_threshold_rate);
    federal = cents(line(withAll, 'fit') - line(base, 'fit') - engineSup + actualSup);
  } else {
    const withUnder = overCap > 0 ? calculatePaycheck({ ...baseInput(i), supplemental: { amount: underCap, method } }) : withAll;
    federal = cents(line(withUnder, 'fit') - line(base, 'fit') + overCap * s.over_threshold_rate);
  }

  // Earlier bonuses are wages too, so year-to-date wages can't be less than year-to-date bonuses.
  const ytdBefore = Math.max(clamp0(i.ytdWages ?? 0), ytdSup) + clamp0(i.regularPay);
  const f = ficaForPeriod(fica, bonus, ytdBefore);
  const stateIncome = cents(line(withAll, 'state') - line(base, 'state'));
  const stateOther = cents(sumLines(withAll, isOther) - sumLines(base, isOther));
  const mod = i.state ? getStateModule(i.state) : null;
  const flatRate = mod ? mod.supplementalRate(i.year) : null;
  const stateMethod: BonusMethodResult['stateMethod'] = !mod ? 'none' : method === 'flat' && flatRate !== null ? 'flat' : 'regular';
  const totalTaxes = cents(federal + f.socialSecurity + f.medicare + f.additionalMedicare + stateIncome + stateOther);
  const net = cents(bonus - totalTaxes);
  return {
    method,
    federal,
    socialSecurity: f.socialSecurity,
    medicare: f.medicare,
    additionalMedicare: f.additionalMedicare,
    stateIncome,
    stateOther,
    stateMethod,
    totalTaxes,
    net,
    rate: bonus > 0 ? totalTaxes / bonus : 0,
    paycheckNet: cents(base.net.perPeriod + net),
  };
}

/** Taxes withheld from a bonus under both federal methods. */
export function bonusTax(i: BonusInput): BonusResult {
  const fed = federalData(i.year).data;
  const base = calculatePaycheck(baseInput(i));
  const mod = i.state ? getStateModule(i.state) : null;
  return {
    bonus: cents(clamp0(i.bonus)),
    regular: { gross: base.gross.perPeriod, net: base.net.perPeriod, federal: line(base, 'fit') },
    flat: methodResult(i, base, 'flat'),
    aggregate: methodResult(i, base, 'aggregate'),
    federalFlatRate: fed.supplemental.flat_rate,
    federalOverRate: fed.supplemental.over_threshold_rate,
    federalThreshold: fed.supplemental.threshold,
    stateFlatRate: mod ? mod.supplementalRate(i.year) : null,
    stateName: mod ? mod.name : null,
  };
}

export interface GrossUpResult {
  /** Gross bonus to pay. */
  gross: number;
  /** What the employee keeps from it (at least the target). */
  net: number;
  result: BonusMethodResult;
}

/**
 * Smallest gross bonus (to the cent) whose take-home under `method` is at least `targetNet`.
 * Solved by bisection on the real calculation, so the Social Security wage base, the Additional
 * Medicare threshold, the 37% band and state rules are all respected.
 */
export function grossUpBonus(i: Omit<BonusInput, 'bonus'>, targetNet: number, method: BonusMethod = 'flat'): GrossUpResult {
  const target = cents(clamp0(targetNet));
  const evalAt = (c: number) => methodResult({ ...i, bonus: c / 100 }, base, method);
  const base = calculatePaycheck(baseInput({ ...i, bonus: 0 }));
  if (target === 0) {
    const r = evalAt(0);
    return { gross: 0, net: r.net, result: r };
  }
  let lo = Math.round(target * 100); // net never exceeds gross
  let hi = lo * 2;
  let guard = 0;
  while (evalAt(hi).net < target && guard++ < 20) hi *= 2;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (evalAt(mid).net >= target) hi = mid;
    else lo = mid;
  }
  let best = evalAt(lo).net >= target ? lo : hi;
  // Rounding to cents can make net step unevenly; make sure no smaller cent amount also works.
  while (best > 1 && evalAt(best - 1).net >= target) best -= 1;
  const r = evalAt(best);
  return { gross: best / 100, net: r.net, result: r };
}
