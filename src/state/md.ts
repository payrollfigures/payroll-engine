/**
 * Maryland: Comptroller of Maryland percentage method (Maryland Employer Withholding Guide), plus the
 * county / Baltimore City local income tax and the special nonresident tax.
 *
 * 1. Wages for the pay period (after 401(k), HSA and Section 125 deductions: Maryland wages follow the
 *    federal definition).
 * 2. If gross wages are under the guide's "do not withhold" amount for the payroll period ($96 weekly,
 *    $192 biweekly … $5,000 a year), nothing is withheld.
 * 3. MW507 exemptions. With `worksheet` on, the MW507 Personal Exemptions Worksheet is applied using this
 *    job's annualised wages as the expected federal AGI: line a = exemptions × exemption value from the
 *    worksheet table ($3,200, reduced to $1,600 / $800 / $0 above $100,000 single or $150,000 joint),
 *    line d = $1,000 per age-65/blind exemption, line f = floor(total ÷ $3,200). With it off, the number
 *    entered is used as MW507 line 1 directly.
 * 4. Taxable income = wages − standard deduction − (exemptions × one exemption), using the per-period
 *    amounts printed in the guide (e.g. biweekly $130.76 and $123.08). Never below zero.
 * 5. State tax: the withholding schedule for SINGLE (single, married filing separately, dependent, and
 *    "married, but withhold at Single rate") or JOINT (married filing jointly, head of household,
 *    surviving spouse). The schedule ignores the 2%–4% bottom brackets (it starts at 4.75%). The
 *    per-period brackets are the annual brackets ÷ periods (daily: ÷ 364, as printed), with base amounts
 *    built from the unrounded thresholds, which is how the printed tables are made.
 * 6. Local tax (`localTaxes`): county or Baltimore City rate × the same taxable income. Graduated counties:
 *    Anne Arundel (and Montgomery from 2027) apply marginal brackets; Frederick applies the rate for the
 *    income band to all taxable income. Brackets are scaled to the pay period like the state brackets.
 *    Nonresidents who work in Maryland pay the 2.25% special nonresident tax instead of a county rate.
 *    The Comptroller's printed tables round each county up to one of ten rates; we use the county's actual
 *    rate, as the Central Payroll Bureau does.
 * 7. Each amount is rounded to cents; MW507 line 2 additional withholding is added to the state line.
 * Bonuses: the guide says to withhold a lump-sum annual bonus at the highest state rate (6.50%) plus the
 * county's highest rate. `supplementalRate` returns the state part; the local line is still computed on
 * the whole paycheck with the formula above.
 * Not modelled: the Delaware / nonreciprocal-state table and the reciprocal exemptions (DC, VA, WV, PA).
 */
import md2026 from '../../data/states/md/2026.json';
import md2027 from '../../data/states/md/2027.json';
import famli2026 from '../../data/leave-programs/md-famli/2026.json';
import famli2027 from '../../data/leave-programs/md-famli/2027.json';
import type { LeaveProgramData } from '../leave';
import { cents, clamp0 } from '../money';
import type { DataFile, TaxYear } from '../types';
import { num, type LocalWithholding, type StateContext, type StateModule } from './types';

export type MdSchedule = 'single' | 'joint';
export type MdStatus = 'single' | 'joint' | 'married_single';

export interface MdBracket {
  over: number;
  rate: number;
}
export interface MdPeriodParams {
  standard_deduction: number;
  exemption: number;
  min_wages: number;
  bracket_divisor: number;
}
export interface MdCounty {
  id: string;
  name: string;
  /** Flat rate, when the county has one. */
  rate?: number;
  /** Graduated counties. 'marginal': each rate applies to the slice in its bracket; 'whole': the rate of the band applies to all taxable income. */
  graduated?: { method: 'marginal' | 'whole'; single: MdBracket[]; joint: MdBracket[] };
}
export interface MdData {
  standard_deduction: number;
  exemption: number;
  per_period: Record<string, MdPeriodParams>;
  min_wages_annual: number;
  brackets: Record<MdSchedule, MdBracket[]>;
  return_bottom_brackets: MdBracket[];
  bonus_state_rate: number;
  exemption_value: Record<MdSchedule, { fagi_over: number; value: number }[]>;
  age65_blind_amount: number;
  nonresident_rate: number;
  no_certificate_local_rate: number;
  local_rate_cap: number;
  counties: MdCounty[];
  minimum_wage: number;
  minimum_wage_note: string;
}

export const MD_DATA: Record<TaxYear, DataFile<MdData>> = {
  2026: md2026 as unknown as DataFile<MdData>,
  2027: md2027 as unknown as DataFile<MdData>,
};
export const MD_FAMLI: Record<TaxYear, DataFile<LeaveProgramData>> = {
  2026: famli2026 as DataFile<LeaveProgramData>,
  2027: famli2027 as DataFile<LeaveProgramData>,
};

const DEFAULT_COUNTY = 'montgomery';

/** Per-period standard deduction, exemption, minimum wages and bracket divisor (printed values; others derived from the annual amounts). */
export function mdPeriodParams(d: MdData, periods: number): MdPeriodParams {
  const p = d.per_period[String(periods)];
  if (p) return p;
  return {
    standard_deduction: cents(d.standard_deduction / periods),
    exemption: cents(d.exemption / periods),
    min_wages: cents(d.min_wages_annual / periods),
    bracket_divisor: periods,
  };
}

/** Marginal tax on `amount` from annual brackets scaled to the period (thresholds ÷ divisor, unrounded). */
export function mdMarginal(brackets: MdBracket[], amount: number, divisor: number): number {
  if (amount <= 0) return 0;
  let tax = 0;
  for (let i = 0; i < brackets.length; i++) {
    const lo = brackets[i]!.over / divisor;
    const hi = i + 1 < brackets.length ? brackets[i + 1]!.over / divisor : Infinity;
    if (amount <= lo) break;
    tax += (Math.min(amount, hi) - lo) * brackets[i]!.rate;
  }
  return tax;
}

/** Rate of the band `amount` falls in (bands are "over X"; the first band starts at $1). */
export function mdBandRate(brackets: MdBracket[], amount: number, divisor: number): number {
  let rate = brackets[0]?.rate ?? 0;
  for (const b of brackets) if (amount > b.over / divisor) rate = b.rate;
  return rate;
}

/** MW507 Personal Exemptions Worksheet: exemption value for the expected federal AGI. */
export function mdExemptionValue(d: MdData, schedule: MdSchedule, fagi: number): number {
  let value = d.exemption;
  for (const row of d.exemption_value[schedule]) if (fagi > row.fagi_over) value = row.value;
  return value;
}

export function mdCounty(d: MdData, id: string): MdCounty {
  return d.counties.find((c) => c.id === id) ?? d.counties.find((c) => c.id === DEFAULT_COUNTY)!;
}

interface MdInputs {
  status: MdStatus;
  exemptions: number;
  age65: number;
  worksheet: boolean;
  resident: boolean;
  county: string;
  extra: number;
}

function readInputs(ctx: StateContext): MdInputs {
  const status = String(ctx.inputs.status ?? (ctx.federalStatus === 'single' ? 'single' : 'joint')) as MdStatus;
  const ws = ctx.inputs.worksheet;
  return {
    status: status === 'joint' || status === 'married_single' ? status : 'single',
    exemptions: Math.max(0, Math.floor(num(ctx.inputs.exemptions, 1))),
    age65: Math.max(0, Math.floor(num(ctx.inputs.age65, 0))),
    worksheet: ws === undefined ? true : ws === true || ws === 'true' || ws === 1 || ws === '1',
    resident: String(ctx.inputs.residency ?? 'resident') !== 'nonresident',
    county: String(ctx.inputs.county ?? DEFAULT_COUNTY),
    extra: Math.max(0, num(ctx.inputs.extra, 0)),
  };
}

/** Steps 2–4: taxable income for the period. Shared by the state and local calculations. */
export function mdTaxable(d: MdData, wagesPerPeriod: number, periods: number, inp: Omit<MdInputs, 'resident' | 'county' | 'extra'>) {
  const pp = mdPeriodParams(d, periods);
  const schedule: MdSchedule = inp.status === 'joint' ? 'joint' : 'single';
  // The worksheet's filing-status column follows how the employee files; "married, but withhold at
  // Single rate" files jointly, so it uses the joint column but the single withholding schedule.
  const worksheetColumn: MdSchedule = inp.status === 'single' ? 'single' : 'joint';
  const steps: { label: string; value: number | string }[] = [{ label: 'Wages this pay period', value: cents(wagesPerPeriod) }];
  let exemptions = inp.exemptions;
  if (inp.worksheet) {
    const fagi = wagesPerPeriod * periods;
    const value = mdExemptionValue(d, worksheetColumn, fagi);
    const lineE = inp.exemptions * value + inp.age65 * d.age65_blind_amount;
    exemptions = Math.floor(lineE / d.exemption);
    steps.push(
      { label: `MW507 worksheet: exemption value at about $${Math.round(fagi).toLocaleString('en-US')} a year`, value },
      { label: `Line e: ${inp.exemptions} × $${value.toLocaleString('en-US')}${inp.age65 ? ` + ${inp.age65} × $${d.age65_blind_amount.toLocaleString('en-US')}` : ''}`, value: lineE },
      { label: `MW507 exemptions (line e ÷ $${d.exemption.toLocaleString('en-US')}, fraction dropped)`, value: exemptions },
    );
  }
  const below = wagesPerPeriod < pp.min_wages;
  const exemptionAmt = cents(exemptions * pp.exemption);
  const taxable = below ? 0 : cents(clamp0(wagesPerPeriod - pp.standard_deduction - exemptionAmt));
  steps.push(
    { label: 'Standard deduction for the pay period', value: pp.standard_deduction },
    { label: `Exemptions (${exemptions} × $${pp.exemption.toLocaleString('en-US')})`, value: exemptionAmt },
  );
  if (below) steps.push({ label: `Wages under $${pp.min_wages.toLocaleString('en-US')} for the period: no withholding`, value: 0 });
  steps.push({ label: 'Taxable income', value: taxable });
  return { taxable, below, schedule, exemptions, divisor: pp.bracket_divisor, steps };
}

export function mdStateWithholding(d: MdData, wagesPerPeriod: number, periods: number, inp: MdInputs) {
  const t = mdTaxable(d, wagesPerPeriod, periods, inp);
  const tax = cents(mdMarginal(d.brackets[t.schedule], t.taxable, t.divisor));
  const steps = [
    ...t.steps,
    { label: `State tax (${t.schedule === 'joint' ? 'joint' : 'single'} schedule, 4.75%–6.50%)`, value: tax },
    ...(inp.extra ? [{ label: 'MW507 line 2 additional withholding', value: inp.extra }] : []),
  ];
  return { amount: cents(tax + inp.extra), steps, taxable: t.taxable };
}

export function mdLocalTax(d: MdData, wagesPerPeriod: number, periods: number, inp: MdInputs): LocalWithholding {
  const t = mdTaxable(d, wagesPerPeriod, periods, inp);
  if (!inp.resident) {
    const amount = cents(t.taxable * d.nonresident_rate);
    return {
      key: 'md_nonresident',
      label: 'Maryland special nonresident tax',
      amount,
      note: `${(d.nonresident_rate * 100).toFixed(2)}% of Maryland taxable income, in place of a county tax.`,
      steps: [{ label: 'Taxable income', value: t.taxable }, { label: `× ${(d.nonresident_rate * 100).toFixed(2)}%`, value: amount }],
    };
  }
  const c = mdCounty(d, inp.county);
  let amount: number;
  let how: string;
  if (c.graduated) {
    const br = c.graduated[t.schedule];
    if (c.graduated.method === 'marginal') {
      amount = cents(mdMarginal(br, t.taxable, t.divisor));
      how = 'graduated brackets';
    } else {
      const rate = mdBandRate(br, t.taxable, t.divisor);
      amount = cents(t.taxable * rate);
      how = `${(rate * 100).toFixed(2)}% for this income band`;
    }
  } else {
    amount = cents(t.taxable * (c.rate ?? 0));
    how = `${((c.rate ?? 0) * 100).toFixed(2)}%`;
  }
  return {
    key: 'md_county',
    label: `${c.name} local income tax`,
    amount,
    note: `On the same taxable income as the state tax (${how}).`,
    steps: [{ label: 'Taxable income', value: t.taxable }, { label: `${c.name} (${how})`, value: amount }],
  };
}

export const maryland: StateModule = {
  code: 'MD',
  name: 'Maryland',
  method: 'Comptroller of Maryland percentage method (Employer Withholding Guide)',
  formName: 'MW507',
  years: [2027, 2026],
  inputs: (year) => {
    const d = MD_DATA[year].data;
    const defs: ReturnType<StateModule['inputs']> = [
      {
        id: 'status',
        label: 'MW507 filing status',
        type: 'select',
        default: 'single',
        options: [
          { value: 'single', label: 'Single (or married filing separately)' },
          { value: 'joint', label: 'Married filing jointly, head of household or surviving spouse' },
          { value: 'married_single', label: 'Married, but withhold at Single rate' },
        ],
      },
      { id: 'exemptions', label: 'Personal exemptions (you, spouse, dependents)', type: 'number', default: 1, min: 0, step: 1, help: 'With the worksheet on, high incomes get fewer MW507 exemptions automatically. With it off, enter the number on MW507 line 1.' },
      { id: 'age65', label: 'Age 65+ or blind (you and spouse)', type: 'number', default: 0, min: 0, step: 1, help: 'Each adds $1,000 on the MW507 worksheet.' },
      { id: 'worksheet', label: 'Apply the MW507 worksheet income limits', type: 'checkbox', default: true },
      {
        id: 'residency',
        label: 'Where do you live?',
        type: 'select',
        default: 'resident',
        options: [
          { value: 'resident', label: 'In Maryland (county tax)' },
          { value: 'nonresident', label: 'Outside Maryland, working in Maryland (2.25% nonresident tax)' },
        ],
      },
      {
        id: 'county',
        label: 'County or Baltimore City of residence',
        type: 'select',
        default: DEFAULT_COUNTY,
        options: d.counties.map((c) => ({ value: c.id, label: c.name })),
      },
      { id: 'extra', label: 'Additional MD withholding per paycheck (MW507 line 2)', type: 'number', default: 0, min: 0, step: 1 },
    ];
    if (MD_FAMLI[year].data.employee_rate > 0) {
      defs.push({ id: 'famliEmployerPays', label: 'My employer pays my FAMLI share', type: 'checkbox', default: false });
    }
    return defs;
  },
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    const r = mdStateWithholding(MD_DATA[ctx.year].data, ctx.wagesPerPeriod, ctx.periods, readInputs(ctx));
    return { amount: r.amount, steps: r.steps };
  },
  localTaxes(ctx) {
    return [mdLocalTax(MD_DATA[ctx.year].data, ctx.wagesPerPeriod, ctx.periods, readInputs(ctx))];
  },
  supplementalRate: (year) => MD_DATA[year].data.bonus_state_rate,
  leavePrograms: (year, inputs) => {
    const p = MD_FAMLI[year].data;
    if (p.employee_rate <= 0) return [];
    const paid = inputs?.famliEmployerPays;
    if (paid === true || paid === 'true' || paid === 1 || paid === '1') return [];
    return [p];
  },
  meta: (year) => [MD_DATA[year].meta, MD_FAMLI[year].meta],
};
