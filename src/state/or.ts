/**
 * Oregon: Department of Revenue "Oregon Withholding Tax Formulas" (150-206-436), annual wages formula.
 *
 * 1. Annualise the period's wages (× pay periods; daily = 260). "Wages" excludes 401(k), HSA and
 *    Section 125 deductions (formula FAQ 6).
 * 2. Schedule: "single with fewer than 3 allowances" uses the single schedule and the single standard
 *    deduction; "single with 3 or more allowances, or married" uses the married schedule and the married
 *    standard deduction. "Married, but withhold at the higher single rate" is treated as single (FAQ 4).
 * 3. Federal tax subtraction: the federal income tax withheld for the year (not FICA, FAQ 1), limited to
 *    the cap for annual wages under $50,000, or to the phase-out amount for the annual wages at $50,000
 *    and over. The phase-out uses the married table only when the OR-W-4 "Married" box is checked
 *    (FAQ 7). The formula uses the employee's actual federal withholding; the engine's state context does
 *    not carry it, so by default we estimate it with the engine's own Pub 15-T percentage method on the
 *    same wages (W-4 2020+, the federal filing status, no Step 2–4 entries). The employee can enter the
 *    actual figure instead (input `fedMode` = "entered").
 * 4. BASE = wages − federal tax subtraction − standard deduction.
 * 5. High-income rule: single and annual wages over $100,000, or married and over $200,000 → allowances = 0.
 *    Interpretation: the rule is applied before the schedule is chosen, so a single employee over $100,000
 *    who claimed 3+ allowances is withheld on the single schedule (with 0 allowances), not the married one.
 *    The publication does not say which comes first; this reading matches its Examples 3 and 4, which
 *    treat such employees as single with no allowances.
 * 6. Tax from the schedule for annual wages under $50,000 or for $50,000 and over, exactly as printed.
 *    The under-$50,000 schedules carry one exemption credit inside their base amounts and the
 *    $50,000-and-over schedules do not; this is kept as printed.
 * 7. Subtract the personal exemption credit × allowances (after the schedule, FAQ 12); never below zero (FAQ 10).
 * 8. Divide by pay periods. The department allows rounding the period amount to the nearest dollar but
 *    does not require it; we keep cents.
 * Modelling choice: if BASE is zero or negative (wages below the standard deduction plus the federal
 * subtraction), no Oregon tax is withheld; the printed schedules start at a BASE of $0.
 *
 * Local taxes (`localTaxes`):
 * - Statewide transit tax: 0.1% of wages (ORS 316.162 wages), employee-paid, no cap; Oregon residents and
 *   nonresidents working in Oregon.
 * - Metro Supportive Housing Services (SHS) and Multnomah County Preschool for All (PFA) personal income
 *   taxes, administered by the City of Portland Revenue Division. By default employers withhold only for
 *   employees earning $200,000 or more: SHS 1% of wages over $200,000, PFA 1.5% over $200,000 and 3% over
 *   $400,000. Employees may opt in (we then withhold the tax estimated from annualised wages and the
 *   filing-status thresholds) or opt out.
 * TriMet and Lane transit payroll taxes are employer-paid and are not modelled.
 */
import or2026 from '../../data/states/or/2026.json';
import or2027 from '../../data/states/or/2027.json';
import plo2026 from '../../data/leave-programs/or-paid-leave/2026.json';
import plo2027 from '../../data/leave-programs/or-paid-leave/2027.json';
import { federalData } from '../data';
import { worksheet1A } from '../federal/worksheet1a';
import type { LeaveProgramData } from '../leave';
import { applyRateTable, cents, clamp0 } from '../money';
import type { DataFile, FilingStatus, RateTable, TaxYear } from '../types';
import { num, type LocalWithholding, type StateModule } from './types';

type Schedule = 'single' | 'married';
interface PhaseOutRow {
  wages_at_least: number;
  max: number;
}

export interface OrData {
  withholding: {
    standard_deduction: Record<Schedule, number>;
    exemption_credit: number;
    low_wage_limit: number;
    married_schedule_min_allowances: number;
    allowances_zero_over: Record<Schedule, number>;
    federal_subtraction_phase_out: Record<Schedule, PhaseOutRow[]>;
    tables: { under_50k: Record<Schedule, RateTable>; '50k_and_over': Record<Schedule, RateTable> };
    supplemental_rate: number;
    no_certificate_rate: number;
  };
  transit: { rate: number };
  /** Paid Leave Oregon: employers with fewer than this many employees pay no employer share. */
  paid_leave_small_employer_under: number;
  metro_shs: {
    rate: number;
    threshold: { single: number; joint: number };
    withholding_threshold: number;
    withholding_rate: number;
  };
  pfa: {
    tiers: { rate: number; threshold: { single: number; joint: number } }[];
    withholding_threshold: number;
    withholding_table: RateTable;
    rate_increase_note: string;
  };
  minimum_wage: number;
  minimum_wage_portland_metro: number;
  minimum_wage_nonurban: number;
  minimum_wage_note: string;
}

export const OR_DATA: Record<TaxYear, DataFile<OrData>> = {
  2026: or2026 as DataFile<OrData>,
  2027: or2027 as DataFile<OrData>,
};
export const OR_PAID_LEAVE: Record<TaxYear, DataFile<LeaveProgramData>> = {
  2026: plo2026 as DataFile<LeaveProgramData>,
  2027: plo2027 as DataFile<LeaveProgramData>,
};

/** OR-W-4 filing status. */
export type OrStatus = 'single' | 'married' | 'married_single';

/** The federal tax subtraction limit for these annual wages: the cap, or the phase-out amount. */
export function orFederalSubtractionLimit(d: OrData, phaseOutTable: Schedule, annualWages: number): number {
  let max = 0;
  for (const row of d.withholding.federal_subtraction_phase_out[phaseOutTable]) {
    if (annualWages >= row.wages_at_least) max = row.max;
    else break;
  }
  return max;
}

/** Federal income tax withholding for the year, estimated with the Pub 15-T percentage method (default W-4). */
export function estimateFederalAnnual(year: TaxYear, status: FilingStatus, wagesPerPeriod: number, periods: number): number {
  const fed = federalData(year).data;
  const r = worksheet1A(fed, { form: '2020', filingStatus: status, step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 }, wagesPerPeriod, periods);
  return cents(r.withholding * periods);
}

export function orWithholdingAnnual(d: OrData, status: OrStatus, annualWages: number, federalWithheldAnnual: number, allowancesClaimed: number) {
  const w = d.withholding;
  const married = status === 'married';
  // High-income rule first: the allowances that remain decide the schedule (see the doc comment).
  const zeroOver = w.allowances_zero_over[married ? 'married' : 'single'];
  const allowances = annualWages > zeroOver ? 0 : allowancesClaimed;
  const schedule: Schedule = married || allowances >= w.married_schedule_min_allowances ? 'married' : 'single';
  const phaseOutTable: Schedule = married ? 'married' : 'single';
  const high = annualWages >= w.low_wage_limit;
  const limit = orFederalSubtractionLimit(d, phaseOutTable, annualWages);
  const fedSub = Math.min(clamp0(federalWithheldAnnual), limit);
  const std = w.standard_deduction[schedule];
  const base = annualWages - fedSub - std;
  const table = (high ? w.tables['50k_and_over'] : w.tables.under_50k)[schedule];
  const tax = base > 0 ? applyRateTable(table, base) : 0;
  const credit = allowances * w.exemption_credit;
  const annual = cents(clamp0(tax - credit));
  const schedName = schedule === 'single' ? 'single, fewer than 3 allowances' : 'single with 3+ allowances, or married';
  const steps: { label: string; value: number | string }[] = [
    { label: 'Annual wages', value: cents(annualWages) },
    { label: 'Federal income tax withheld for the year', value: cents(federalWithheldAnnual) },
    { label: `Federal tax subtraction (limited to $${limit.toLocaleString('en-US')})`, value: cents(fedSub) },
    { label: `Standard deduction (${schedule})`, value: std },
    { label: 'BASE', value: cents(Math.max(0, base)) },
    { label: `Tax from the ${high ? '$50,000-and-over' : 'under-$50,000'} schedule (${schedName})`, value: cents(tax) },
    {
      label:
        allowances !== allowancesClaimed
          ? `Exemption credit: allowances set to 0 above $${zeroOver.toLocaleString('en-US')} of wages`
          : `Exemption credit (${allowances} × $${w.exemption_credit})`,
      value: cents(credit),
    },
    { label: 'Annual Oregon withholding', value: annual },
  ];
  return { annual, steps, schedule, base, fedSub, limit, allowances };
}

function bool(v: unknown): boolean {
  return v === true || v === 'true' || v === 1 || v === '1';
}

/** Metro SHS and Multnomah PFA tax estimated from annual wages and the filing-status thresholds. */
export function orMetroLiability(d: OrData, annualWages: number, joint: boolean): number {
  const t = joint ? d.metro_shs.threshold.joint : d.metro_shs.threshold.single;
  return cents(d.metro_shs.rate * clamp0(annualWages - t));
}
export function orPfaLiability(d: OrData, annualWages: number, joint: boolean): number {
  return cents(d.pfa.tiers.reduce((a, tier) => a + tier.rate * clamp0(annualWages - (joint ? tier.threshold.joint : tier.threshold.single)), 0));
}

export type OrLocalMode = 'required' | 'optin' | 'optout';

export function orLocalTaxesAnnual(d: OrData, annualWages: number, opts: { metro: boolean; multnomah: boolean; joint: boolean; mode: OrLocalMode }) {
  const out: { key: string; label: string; annual: number; liability: number; withheld: boolean }[] = [];
  const required = annualWages >= d.metro_shs.withholding_threshold;
  if (opts.metro) {
    const liability = orMetroLiability(d, annualWages, opts.joint);
    let annual = 0;
    if (opts.mode === 'optin') annual = liability;
    else if (opts.mode === 'required' && required) annual = cents(d.metro_shs.withholding_rate * clamp0(annualWages - d.metro_shs.withholding_threshold));
    out.push({ key: 'metro_shs', label: 'Metro SHS tax', annual, liability, withheld: annual > 0 });
  }
  if (opts.multnomah) {
    const liability = orPfaLiability(d, annualWages, opts.joint);
    let annual = 0;
    if (opts.mode === 'optin') annual = liability;
    else if (opts.mode === 'required' && annualWages >= d.pfa.withholding_threshold) annual = cents(applyRateTable(d.pfa.withholding_table, annualWages));
    out.push({ key: 'multnomah_pfa', label: 'Multnomah County PFA tax', annual, liability, withheld: annual > 0 });
  }
  return out;
}

const usd0 = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

export const oregon: StateModule = {
  code: 'OR',
  name: 'Oregon',
  method: 'Oregon Withholding Tax Formulas (150-206-436), annual wages formula',
  formName: 'OR-W-4',
  years: [2027, 2026],
  inputs: (year) => {
    const d = OR_DATA[year].data;
    return [
      {
        id: 'status',
        label: 'OR-W-4 filing status',
        type: 'select',
        default: 'single',
        options: [
          { value: 'single', label: 'Single (also head of household)' },
          { value: 'married', label: 'Married' },
          { value: 'married_single', label: 'Married, but withhold at the higher single rate' },
        ],
      },
      { id: 'allowances', label: 'OR-W-4 allowances', type: 'number', default: 1, min: 0, step: 1, help: `Each allowance takes $${d.withholding.exemption_credit} a year off Oregon withholding. Single filers with 3 or more allowances are withheld on the married schedule.` },
      { id: 'extra', label: 'Additional Oregon withholding per paycheck', type: 'number', default: 0, min: 0, step: 1 },
      {
        id: 'fedMode',
        label: 'Federal tax used in the Oregon formula',
        type: 'select',
        default: 'estimate',
        options: [
          { value: 'estimate', label: 'Estimate it from my pay (standard W-4)' },
          { value: 'entered', label: 'Use the amount I enter below' },
        ],
        help: 'Oregon subtracts federal income tax withheld, up to a limit, before applying its rates.',
      },
      { id: 'fedWithheld', label: 'Federal income tax withheld per paycheck', type: 'number', default: 0, min: 0, step: 1, help: 'Only used when you choose to enter the amount. Do not include Social Security or Medicare.' },
      { id: 'metro', label: 'Live in the Metro district', type: 'checkbox', default: false, help: 'Metro covers the urban parts of Multnomah, Washington and Clackamas counties, including Portland. Working there counts too.' },
      { id: 'multnomah', label: 'Live in Multnomah County', type: 'checkbox', default: false, help: 'Includes most of Portland, Gresham and Troutdale. Working there counts too.' },
      { id: 'joint', label: 'Filing jointly', type: 'checkbox', default: false, help: 'For the Metro and Preschool for All thresholds. Head of household counts as joint.' },
      {
        id: 'localMode',
        label: 'Metro / Preschool for All withholding',
        type: 'select',
        default: 'required',
        options: [
          { value: 'required', label: `Employer default (withheld only on wages over ${usd0(d.metro_shs.withholding_threshold)})` },
          { value: 'optin', label: 'I opted in to withholding' },
          { value: 'optout', label: 'I opted out of withholding' },
        ],
      },
    ];
  },
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    const d = OR_DATA[ctx.year].data;
    const statusIn = String(ctx.inputs.status ?? (ctx.federalStatus === 'mfj' ? 'married' : 'single'));
    const status: OrStatus = statusIn === 'married' || statusIn === 'married_single' ? statusIn : 'single';
    const allowances = Math.max(0, Math.floor(num(ctx.inputs.allowances, 1)));
    const extra = Math.max(0, num(ctx.inputs.extra, 0));
    const entered = String(ctx.inputs.fedMode ?? 'estimate') === 'entered';
    const annualWages = ctx.wagesPerPeriod * ctx.periods;
    const fedAnnual = entered
      ? cents(Math.max(0, num(ctx.inputs.fedWithheld, 0)) * ctx.periods)
      : estimateFederalAnnual(ctx.year, ctx.federalStatus, ctx.wagesPerPeriod, ctx.periods);
    const r = orWithholdingAnnual(d, status, annualWages, fedAnnual, allowances);
    const perPeriod = cents(r.annual / ctx.periods);
    const steps = [...r.steps];
    steps[1] = { label: entered ? 'Federal income tax withheld for the year (entered)' : 'Federal income tax withheld for the year (estimated, standard W-4)', value: cents(fedAnnual) };
    steps.push({ label: `Divided by ${ctx.periods} pay periods`, value: perPeriod });
    if (extra) steps.push({ label: 'OR-W-4 additional withholding', value: extra });
    return { amount: cents(perPeriod + extra), steps };
  },
  supplementalRate: (year) => OR_DATA[year].data.withholding.supplemental_rate,
  leavePrograms: (year) => [OR_PAID_LEAVE[year].data],
  localTaxes(ctx) {
    const d = OR_DATA[ctx.year].data;
    const wages = ctx.wagesPerPeriod;
    const transit = cents(wages * d.transit.rate);
    const lines: LocalWithholding[] = [
      {
        key: 'or_transit',
        label: 'Oregon statewide transit tax',
        amount: transit,
        note: `${(d.transit.rate * 100).toFixed(1)}% of wages, no cap.`,
        steps: [
          { label: 'Wages this pay period', value: cents(wages) },
          { label: `× ${(d.transit.rate * 100).toFixed(1)}%`, value: transit },
        ],
      },
    ];
    const modeIn = String(ctx.inputs.localMode ?? 'required');
    const mode: OrLocalMode = modeIn === 'optin' || modeIn === 'optout' ? modeIn : 'required';
    const annualWages = wages * ctx.periods;
    for (const t of orLocalTaxesAnnual(d, annualWages, {
      metro: bool(ctx.inputs.metro),
      multnomah: bool(ctx.inputs.multnomah),
      joint: bool(ctx.inputs.joint),
      mode,
    })) {
      if (!t.withheld && t.liability <= 0) continue;
      const amount = cents(t.annual / ctx.periods);
      lines.push({
        key: t.key,
        label: t.label,
        amount,
        note: t.withheld
          ? mode === 'optin'
            ? 'Withheld because you opted in, on annualised wages over your filing-status threshold.'
            : `Required withholding on wages over ${usd0(d.metro_shs.withholding_threshold)}.`
          : `Not withheld. Estimated tax due when you file: about ${usd0(t.liability)} for the year.`,
        steps: [
          { label: 'Annualised wages', value: cents(annualWages) },
          { label: 'Annual amount withheld', value: t.annual },
          { label: 'Estimated annual tax at your filing-status threshold', value: t.liability },
          { label: `Divided by ${ctx.periods} pay periods`, value: amount },
        ],
      });
    }
    return lines;
  },
  meta: (year) => [OR_DATA[year].meta, OR_PAID_LEAVE[year].meta],
};
