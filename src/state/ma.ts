/**
 * Massachusetts: DOR Circular M percentage method for wages (2026 edition, Rev. 12/25, p. 12).
 * From the employee's total wages for the period:
 * 1. Subtract the Social Security and Medicare (and MA/US/railroad retirement) deductions,
 *    at most $2,000 a year.
 * 2. Subtract the exemption factor for the pay period (Form M-4 line 4 total; nothing if 0).
 *    1 exemption: the "claiming 1" factor; more than 1: per-exemption amount × number + the fixed amount.
 * 3. Multiply by the number of pay periods.
 * 4. Annual tax: 5% of the amount up to the surtax threshold, plus 9% (5% + 4% surtax) above it.
 * 5. Divide by the number of pay periods.
 * 6. Head of household: subtract the head-of-household tax value.
 * 7. Blind: subtract the blindness tax value for each blind person (employee and/or spouse).
 * Do not withhold from employees claiming one or more exemptions whose wages are below the
 * low-wage threshold, or from full-time students who fill in M-4 item D.
 *
 * Modelling notes:
 * - Step 1 is applied per paycheck as the lesser of this period's Social Security + Medicare and
 *   $2,000 ÷ pay periods (rounded to cents). Circular M instead stops the deduction once $2,000 is
 *   reached during the year; the annual total is the same for anyone earning over about $26,150,
 *   and the DOR wage-bracket tables use the same per-period cap. Retirement-system contributions
 *   (public employees) are not modelled.
 * - Circular M lists factors for weekly, biweekly, semi-monthly, monthly, daily and annual pay.
 *   Its daily figures assume 365 days a year, while the engine's daily pay assumes 260 workdays,
 *   so daily, quarterly and semi-annual pay use the annual figure ÷ pay periods (Circular M's rule
 *   for "other regular pay periods").
 * - Supplemental pay: Circular M section G withholds 5% (9% on any part that takes annualised wages
 *   over the surtax threshold). The flat rate returned here is the 5%.
 */
import ma2026 from '../../data/states/ma/2026.json';
import ma2027 from '../../data/states/ma/2027.json';
import pfml2026 from '../../data/leave-programs/ma-pfml/2026.json';
import pfml2027 from '../../data/leave-programs/ma-pfml/2027.json';
import { ficaData } from '../data';
import { cents, clamp0 } from '../money';
import type { LeaveProgramData } from '../leave';
import type { DataFile, TaxYear } from '../types';
import { num, type StateInputValue, type StateModule } from './types';

type PeriodKey = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly' | 'daily' | 'annual';
interface ExemptionFactor {
  one: number;
  per: number;
  plus: number;
}

export interface MaData {
  rate: number;
  surtax_rate: number;
  surtax_threshold: number;
  fica_deduction_cap: number;
  exemption_factors: Record<PeriodKey, ExemptionFactor>;
  hoh_tax_value: Record<PeriodKey, number>;
  blind_tax_value: Record<PeriodKey, number>;
  no_withholding_below: Record<PeriodKey, number>;
  supplemental_rate: number;
  minimum_wage: number;
  minimum_wage_note: string;
}

export interface MaPfmlData extends LeaveProgramData {
  family_rate: number;
  medical_rate: number;
  employee_family_rate: number;
  employee_medical_rate: number;
  /** Employer's minimum share for 25+ covered individuals. */
  employer_rate: number;
  /** Effective total for employers with fewer than `small_employer_threshold` covered individuals. */
  small_employer_total_rate: number;
  small_employer_threshold: number;
}

export const MA_DATA: Record<TaxYear, DataFile<MaData>> = {
  2026: ma2026 as DataFile<MaData>,
  2027: ma2027 as DataFile<MaData>,
};
export const MA_PFML: Record<TaxYear, DataFile<MaPfmlData>> = {
  2026: pfml2026 as DataFile<MaPfmlData>,
  2027: pfml2027 as DataFile<MaPfmlData>,
};

/** Circular M pay periods with their own published figures (daily is handled as "other"; see above). */
const PERIOD_KEYS: Record<number, PeriodKey> = { 52: 'weekly', 26: 'biweekly', 24: 'semimonthly', 12: 'monthly', 1: 'annual' };

function bool(v: StateInputValue | undefined, fallback: boolean): boolean {
  if (v === undefined || v === '') return fallback;
  return v === true || v === 'true' || v === 1 || v === '1' || v === 'on';
}

/** Exemption factor for the period (step 2). */
export function maExemptionFactor(d: MaData, exemptions: number, periods: number): number {
  if (exemptions <= 0) return 0;
  const key = PERIOD_KEYS[periods];
  const f = key ? d.exemption_factors[key] : d.exemption_factors.annual;
  const amount = exemptions === 1 ? f.one : f.per * exemptions + f.plus;
  return key ? amount : cents(amount / periods);
}

function perPeriodValue(table: Record<PeriodKey, number>, periods: number): number {
  const key = PERIOD_KEYS[periods];
  return key ? table[key] : cents(table.annual / periods);
}

export interface MaOptions {
  exemptions: number;
  hoh: boolean;
  blindCount: number;
  student: boolean;
  extra: number;
  /** Social Security + Medicare wages for the period (defaults to the state wages). */
  ficaWages?: number;
  /** Social Security + Medicare employee rate (6.2% + 1.45%). */
  ficaRate: number;
}

export function maWithholding(d: MaData, wagesPerPeriod: number, periods: number, o: MaOptions) {
  const steps: { label: string; value: number | string }[] = [{ label: 'Wages this pay period', value: cents(wagesPerPeriod) }];
  const extra = cents(Math.max(0, o.extra));
  const done = (tax: number) => {
    if (extra) steps.push({ label: 'M-4 line 5 additional withholding', value: extra });
    return { amount: cents(tax + extra), steps };
  };
  if (o.student) {
    steps.push({ label: 'Full-time student (M-4 item D): no withholding', value: 0 });
    return done(0);
  }
  const lowWage = perPeriodValue(d.no_withholding_below, periods);
  if (o.exemptions >= 1 && wagesPerPeriod < lowWage) {
    steps.push({ label: `Wages below ${lowWage.toLocaleString('en-US', { style: 'currency', currency: 'USD' })} with 1+ exemptions: no withholding`, value: 0 });
    return done(0);
  }
  const fica = cents((o.ficaWages ?? wagesPerPeriod) * o.ficaRate);
  const ficaCap = cents(d.fica_deduction_cap / periods);
  const ficaDed = Math.min(fica, ficaCap);
  const exFactor = maExemptionFactor(d, o.exemptions, periods);
  const base = clamp0(wagesPerPeriod - ficaDed - exFactor);
  const annual = base * periods;
  const regular = Math.min(annual, d.surtax_threshold) * d.rate;
  const surtaxPart = clamp0(annual - d.surtax_threshold) * (d.rate + d.surtax_rate);
  const annualTax = regular + surtaxPart;
  const perPeriod = cents(annualTax / periods);
  const hoh = o.hoh ? perPeriodValue(d.hoh_tax_value, periods) : 0;
  const blind = o.blindCount * perPeriodValue(d.blind_tax_value, periods);
  const tax = cents(clamp0(perPeriod - hoh - blind));
  steps.push(
    { label: `Social Security and Medicare deduction (at most $${d.fica_deduction_cap.toLocaleString('en-US')} a year ÷ ${periods})`, value: cents(ficaDed) },
    { label: `Exemption factor (${o.exemptions} M-4 exemption${o.exemptions === 1 ? '' : 's'})`, value: exFactor },
    { label: `Annualised taxable wages (× ${periods})`, value: cents(annual) },
    { label: `Annual tax: ${(d.rate * 100).toFixed(0)}% up to $${d.surtax_threshold.toLocaleString('en-US')}, ${((d.rate + d.surtax_rate) * 100).toFixed(0)}% above`, value: cents(annualTax) },
    { label: 'Divided by pay periods', value: perPeriod },
  );
  if (hoh) steps.push({ label: 'Head of household tax value', value: -hoh });
  if (blind) steps.push({ label: `Blindness tax value (${o.blindCount} × ${perPeriodValue(d.blind_tax_value, periods)})`, value: -cents(blind) });
  return done(tax);
}

export function maLeavePrograms(year: TaxYear, inputs?: Record<string, StateInputValue>): LeaveProgramData[] {
  const p = MA_PFML[year].data;
  const large = bool(inputs?.employer25, true);
  return [
    {
      short_name: p.short_name,
      name: p.name,
      total_rate: large ? p.total_rate : p.small_employer_total_rate,
      employee_rate: p.employee_rate,
      wage_cap: p.wage_cap,
    },
  ];
}

export const massachusetts: StateModule = {
  code: 'MA',
  name: 'Massachusetts',
  method: 'DOR Circular M percentage method',
  formName: 'M-4',
  years: [2027, 2026],
  inputs: () => [
    {
      id: 'personal',
      label: 'M-4 line 1: your personal exemption',
      type: 'select',
      default: '1',
      options: [
        { value: '1', label: '1 – yourself' },
        { value: '2', label: '2 – yourself, age 65 or over' },
        { value: '0', label: '0 – no M-4 filed, or claimed by another employer' },
      ],
    },
    {
      id: 'spouse',
      label: 'M-4 line 2: spouse',
      type: 'select',
      default: '0',
      options: [
        { value: '0', label: '0 – not claiming a spouse' },
        { value: '4', label: '4 – spouse' },
        { value: '5', label: '5 – spouse age 65 or over' },
      ],
      help: 'Only if your spouse is not working or not claiming their own exemption.',
    },
    { id: 'dependents', label: 'M-4 line 3: dependents', type: 'number', default: 0, min: 0, step: 1, help: 'One per dependent, plus 1 more if any dependent will be under 12 at year end.' },
    { id: 'hoh', label: 'I will file as head of household (M-4 item A)', type: 'checkbox', default: false },
    { id: 'blind', label: 'I am blind (M-4 item B)', type: 'checkbox', default: false },
    { id: 'spouseBlind', label: 'My spouse is blind and not subject to withholding (M-4 item C)', type: 'checkbox', default: false },
    { id: 'student', label: 'Full-time student earning $8,000 or less (M-4 item D)', type: 'checkbox', default: false },
    { id: 'extra', label: 'Additional MA withholding per paycheck (M-4 line 5)', type: 'number', default: 0, min: 0, step: 1 },
    {
      id: 'employer25',
      label: 'Your employer has 25 or more employees',
      type: 'checkbox',
      default: true,
      help: 'PFML counts "covered individuals": employees and certain 1099 contractors. It changes what your employer pays for PFML, not your own deduction.',
    },
  ],
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    const d = MA_DATA[ctx.year].data;
    const f = ficaData(ctx.year).data;
    const exemptions =
      Math.max(0, Math.floor(num(ctx.inputs.personal, 1))) +
      Math.max(0, Math.floor(num(ctx.inputs.spouse, 0))) +
      Math.max(0, Math.floor(num(ctx.inputs.dependents, 0)));
    return maWithholding(d, ctx.wagesPerPeriod, ctx.periods, {
      exemptions,
      hoh: bool(ctx.inputs.hoh, false),
      blindCount: (bool(ctx.inputs.blind, false) ? 1 : 0) + (bool(ctx.inputs.spouseBlind, false) ? 1 : 0),
      student: bool(ctx.inputs.student, false),
      extra: num(ctx.inputs.extra, 0),
      ficaWages: ctx.ficaWagesPerPeriod,
      ficaRate: f.social_security.employee_rate + f.medicare.employee_rate,
    });
  },
  supplementalRate: (year) => MA_DATA[year].data.supplemental_rate,
  leavePrograms: (year, inputs) => maLeavePrograms(year, inputs),
  meta: (year) => [MA_DATA[year].meta, MA_PFML[year].meta],
};
