/**
 * Indiana: state and county income tax withholding from DOR Departmental Notice #1
 * ("How to Compute Withholding for State and County Income Tax").
 *
 * 1. Deduction constants (DN#1 Tables A–C): exemption amount × number claimed ÷ pay periods, rounded to
 *    cents, looked up separately for each table:
 *      Table A  $1,000 × WH-4 line 5 (yourself, spouse, dependents, 65+/blind)
 *      Table B  $1,500 × line 6 (additional dependents) and, as a separate lookup, $1,500 × line 7
 *               (first-time additional dependents)
 *      Table C  $3,000 × line 8 (adopted dependents)
 *    Daily constants are annual ÷ 365, as DN#1 prints them (e.g. $2.74 for one Table A exemption).
 * 2. Taxable wages = wages for the period − total deduction constant.
 * 3. State tax = taxable × state rate; county tax = taxable × county rate; each rounded to cents
 *    (DN#1 worked example: weekly $800 → $473.08 taxable → $13.96 state, $4.73 county at 1%).
 *    WH-4 lines 9 and 10 (additional state / county withholding) are added to each line.
 * County (`localTaxes`): the county you live in on 1 January. If you lived outside Indiana on 1 January
 * (or in a county with no rate), the county of your principal place of work on 1 January. All 92 counties
 * levy a rate; rates can change each 1 January and 1 October and are read from the data file.
 * Bonuses: DN#1 says one-time payments are withheld "without exemptions", i.e. at the flat state rate, so
 * `supplementalRate` returns the state rate. The county line is computed on the whole paycheck with the
 * per-period exemptions (a small simplification for paychecks that include a bonus).
 * Pre-tax deductions: DN#1 does not address them; Indiana withholding wages are taken as federal taxable
 * wages, so 401(k), HSA and Section 125 deductions are excluded.
 */
import in2026 from '../../data/states/in/2026.json';
import in2027 from '../../data/states/in/2027.json';
import { cents, clamp0 } from '../money';
import type { DataFile, TaxYear } from '../types';
import { num, type LocalWithholding, type StateInputDef, type StateInputValue, type StateModule } from './types';

export interface InCounty {
  /** DOR county number, 01–92. */
  code: string;
  id: string;
  name: string;
  rate: number;
}

export interface InData {
  rate: number;
  personal_exemption: number;
  additional_dependent_exemption: number;
  first_time_dependent_exemption: number;
  adopted_dependent_exemption: number;
  /** Days DN#1 uses for daily deduction constants. */
  daily_exemption_days: number;
  minimum_wage: number;
  minimum_wage_note: string;
  county_rates_effective_from: string;
  county_rates_revision: string;
  counties: InCounty[];
}

export const IN_DATA: Record<TaxYear, DataFile<InData>> = {
  2026: in2026 as DataFile<InData>,
  2027: in2027 as DataFile<InData>,
};

export interface InExemptions {
  /** WH-4 line 5. */
  personal: number;
  /** WH-4 line 6. */
  dependents: number;
  /** WH-4 line 7. */
  firstTime: number;
  /** WH-4 line 8. */
  adopted: number;
}

const pct = (r: number) => `${(r * 100).toFixed(4).replace(/\.?0+$/, '')}%`;

/** DN#1 deduction constants for one pay period. */
export function inDeductionConstants(d: InData, periods: number, ex: InExemptions) {
  const p = periods === 260 ? d.daily_exemption_days : periods;
  const a = cents((ex.personal * d.personal_exemption) / p);
  const b = cents((ex.dependents * d.additional_dependent_exemption) / p);
  const b7 = cents((ex.firstTime * d.first_time_dependent_exemption) / p);
  const c = cents((ex.adopted * d.adopted_dependent_exemption) / p);
  return { a, b, b7, c, total: cents(a + b + b7 + c), divisor: p };
}

export function inTaxable(d: InData, wagesPerPeriod: number, periods: number, ex: InExemptions) {
  const k = inDeductionConstants(d, periods, ex);
  return { ...k, taxable: cents(clamp0(wagesPerPeriod - k.total)) };
}

function constantSteps(k: ReturnType<typeof inDeductionConstants>, wagesPerPeriod: number) {
  return [
    { label: 'Wages this pay period', value: cents(wagesPerPeriod) },
    { label: 'Table A: personal exemptions ($1,000 each)', value: k.a },
    ...(k.b ? [{ label: 'Table B: additional dependents ($1,500 each)', value: k.b }] : []),
    ...(k.b7 ? [{ label: 'Table B: first-time additional dependents ($1,500 each)', value: k.b7 }] : []),
    ...(k.c ? [{ label: 'Table C: adopted dependents ($3,000 each)', value: k.c }] : []),
    { label: `Deduction constant (annual amounts ÷ ${k.divisor})`, value: k.total },
  ];
}

export function inWithholding(d: InData, wagesPerPeriod: number, periods: number, ex: InExemptions, extra: number) {
  const t = inTaxable(d, wagesPerPeriod, periods, ex);
  const tax = cents(t.taxable * d.rate);
  return {
    amount: cents(tax + extra),
    steps: [
      ...constantSteps(t, wagesPerPeriod),
      { label: 'Taxable wages', value: t.taxable },
      { label: `× ${pct(d.rate)}`, value: tax },
      ...(extra ? [{ label: 'WH-4 line 9 additional state withholding', value: extra }] : []),
    ],
  };
}

export function inCounty(d: InData, id: string | undefined): InCounty | null {
  if (!id || id === 'none') return null;
  return d.counties.find((c) => c.id === id) ?? null;
}

/** The county whose rate applies: residence on 1 January, else (nonresident or no rate) the work county. */
export function inApplicableCounty(d: InData, homeId: string | undefined, workId: string | undefined): { county: InCounty; basis: 'residence' | 'work' } | null {
  const home = inCounty(d, homeId);
  if (home && home.rate > 0) return { county: home, basis: 'residence' };
  const work = inCounty(d, workId);
  if (work && work.rate > 0) return { county: work, basis: 'work' };
  return null;
}

export function inCountyTax(d: InData, wagesPerPeriod: number, periods: number, ex: InExemptions, homeId: string | undefined, workId: string | undefined, extra: number): LocalWithholding[] {
  const pick = inApplicableCounty(d, homeId, workId);
  if (!pick) return [];
  const { county, basis } = pick;
  const t = inTaxable(d, wagesPerPeriod, periods, ex);
  const tax = cents(t.taxable * county.rate);
  return [
    {
      key: 'in_county',
      label: `${county.name} County income tax`,
      amount: cents(tax + extra),
      note: basis === 'residence' ? `${pct(county.rate)}: county of residence on 1 January.` : `${pct(county.rate)}: county of principal employment on 1 January (you lived outside Indiana on 1 January).`,
      steps: [
        ...constantSteps(t, wagesPerPeriod),
        { label: 'Taxable wages', value: t.taxable },
        { label: `× ${pct(county.rate)} (${county.name} County)`, value: tax },
        ...(extra ? [{ label: 'WH-4 line 10 additional county withholding', value: extra }] : []),
      ],
    },
  ];
}

function readExemptions(inputs: Record<string, StateInputValue>): InExemptions {
  const n = (v: StateInputValue | undefined, f: number) => Math.max(0, Math.floor(num(v, f)));
  return { personal: n(inputs.personal, 1), dependents: n(inputs.dependents, 0), firstTime: n(inputs.firstTime, 0), adopted: n(inputs.adopted, 0) };
}

export const indiana: StateModule = {
  code: 'IN',
  name: 'Indiana',
  method: 'DOR Departmental Notice #1 state and county formula',
  formName: 'WH-4',
  years: [2027, 2026],
  inputs: (year): StateInputDef[] => {
    const d = IN_DATA[year].data;
    const counties = d.counties.map((c) => ({ value: c.id, label: c.name }));
    return [
      { id: 'personal', label: 'WH-4 line 5 personal exemptions', type: 'number', default: 1, min: 0, step: 1, help: 'Yourself, your spouse, each dependent, plus 1 each if you or your spouse are 65+ or blind.' },
      { id: 'dependents', label: 'WH-4 line 6 additional dependent exemptions', type: 'number', default: 0, min: 0, step: 1, help: 'Qualifying dependent children already counted on line 3.' },
      { id: 'firstTime', label: 'WH-4 line 7 first-time additional dependents', type: 'number', default: 0, min: 0, step: 1 },
      { id: 'adopted', label: 'WH-4 line 8 adopted dependents', type: 'number', default: 0, min: 0, step: 1 },
      { id: 'homeCounty', label: 'County you live in on 1 January', type: 'select', default: 'marion', options: [{ value: 'none', label: 'I did not live in Indiana on 1 January' }, ...counties], help: 'Your county on 1 January sets the rate for the whole year, even if you move.' },
      { id: 'workCounty', label: 'County you work in on 1 January', type: 'select', default: 'none', options: [{ value: 'none', label: 'None / not in Indiana' }, ...counties], help: 'Used only if you did not live in Indiana on 1 January.' },
      { id: 'extra', label: 'Additional state withholding per paycheck (WH-4 line 9)', type: 'number', default: 0, min: 0, step: 1 },
      { id: 'extraCounty', label: 'Additional county withholding per paycheck (WH-4 line 10)', type: 'number', default: 0, min: 0, step: 1 },
    ];
  },
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    return inWithholding(IN_DATA[ctx.year].data, ctx.wagesPerPeriod, ctx.periods, readExemptions(ctx.inputs), Math.max(0, num(ctx.inputs.extra, 0)));
  },
  localTaxes(ctx) {
    return inCountyTax(
      IN_DATA[ctx.year].data,
      ctx.wagesPerPeriod,
      ctx.periods,
      readExemptions(ctx.inputs),
      String(ctx.inputs.homeCounty ?? 'marion'),
      String(ctx.inputs.workCounty ?? 'none'),
      Math.max(0, num(ctx.inputs.extraCounty, 0)),
    );
  },
  supplementalRate: (year) => IN_DATA[year].data.rate,
  leavePrograms: () => [],
  meta: (year) => [IN_DATA[year].meta],
};
