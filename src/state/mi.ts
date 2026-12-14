/**
 * Michigan: flat-rate withholding from Treasury Form 446 (Michigan Income Tax Withholding Guide),
 * plus city income taxes.
 *
 * State (Form 446 / MI-W4):
 *   tax = rate × (wages − MI-W4 exemptions × personal exemption ÷ pay periods), rounded to cents,
 *   plus MI-W4 additional withholding. The exemption allowance is not rounded before subtracting.
 *   Bonuses and other supplemental pay: the flat rate with no exemption adjustment (Form 446,
 *   "Bonuses and Other Payments"), so `supplementalRate` returns the state rate.
 *   Pre-tax deductions: Form 446 says fringe benefits follow federal guidelines (401(k), cafeteria
 *   plans), so 401(k), HSA and Section 125 deductions excluded federally are excluded here.
 *
 * City income taxes (`localTaxes`), Uniform City Income Tax Ordinance (MCL 141.601 et seq.; Detroit's
 * own ordinance has the same withholding rules, Treasury Form 5469):
 *   - City exemption per pay period = annual city exemption ÷ pay periods, rounded to cents (daily pay:
 *     ÷ 365, as the Detroit, Walker and East Lansing guides print it), × the number of city exemptions.
 *   - Lives in a taxing city, works outside any taxing city (or in the same city): resident rate on all
 *     wages after exemptions.
 *   - Lives outside any taxing city, works in one: nonresident rate on wages after exemptions.
 *   - Lives in one taxing city, works in another: the employer withholds for both cities. The work city
 *     gets its nonresident rate. The home city gets its resident rate minus the work city's nonresident
 *     rate, but never less than the home city's own nonresident rate. This one rule reproduces every
 *     city's published instruction (standard 1% cities and Port Huron: 0.5%; Detroit: 2.4% minus the other
 *     city's rate; Saginaw: 1.5% minus the other rate, not below 0.75%).
 * Simplifications (also stated on the page):
 *   - All of the employee's work is assumed to be performed in the work city (nonresidents are taxed only on
 *     the in-city share, and not at all if that share is under 25%).
 *   - The employer is assumed to be required to withhold for the employee's home city (it is located or does
 *     business there, or withholds voluntarily). Employers with no presence in the home city need not.
 *   - City wages are federal taxable (Box 1) wages, the figure the city returns use; the same count of city
 *     exemptions applies to both cities.
 *   - Only the 17 cities whose rate and withholding exemption we confirmed from an official document are
 *     modelled; the other 7 taxing cities are listed in `not_covered`.
 */
import mi2026 from '../../data/states/mi/2026.json';
import mi2027 from '../../data/states/mi/2027.json';
import { cents, clamp0 } from '../money';
import type { DataFile, TaxYear } from '../types';
import { num, type LocalWithholding, type StateInputDef, type StateModule } from './types';

export interface MiCity {
  id: string;
  name: string;
  resident_rate: number;
  nonresident_rate: number;
  /** Annual withholding exemption per city exemption claimed (0 = city withholds with no exemptions). */
  exemption: number;
  note?: string;
}

export interface MiData {
  rate: number;
  personal_exemption: number;
  supplemental_rate: number;
  minimum_wage: number;
  minimum_wage_note: string;
  /** Days used for the daily-pay city exemption (the guides print annual ÷ 365). */
  city_daily_exemption_days: number;
  cities: MiCity[];
  /** Taxing cities we do not model, with the reason. */
  not_covered: { id: string; name: string; reason: string }[];
}

export const MI_DATA: Record<TaxYear, DataFile<MiData>> = {
  2026: mi2026 as DataFile<MiData>,
  2027: mi2027 as DataFile<MiData>,
};

const pct = (r: number) => `${(r * 100).toFixed(3).replace(/\.?0+$/, '')}%`;
/** Round a rate to 6 decimals so differences such as 0.024 − 0.0075 do not carry float noise. */
const r6 = (r: number) => Math.round(r * 1e6) / 1e6;

export function miWithholding(d: MiData, wagesPerPeriod: number, periods: number, exemptions: number, extra: number) {
  const allowance = (exemptions * d.personal_exemption) / periods;
  const taxable = clamp0(wagesPerPeriod - allowance);
  const tax = cents(taxable * d.rate);
  return {
    amount: cents(tax + extra),
    steps: [
      { label: 'Wages this pay period', value: cents(wagesPerPeriod) },
      { label: `Exemptions: ${exemptions} × $${d.personal_exemption.toLocaleString('en-US')} ÷ ${periods}`, value: cents(allowance) },
      { label: 'Taxable wages', value: cents(taxable) },
      { label: `× ${(d.rate * 100).toFixed(2)}%`, value: tax },
      ...(extra ? [{ label: 'MI-W4 additional withholding', value: extra }] : []),
    ],
  };
}

/** City exemption allowance for one pay period. */
export function miCityExemption(d: MiData, city: MiCity, periods: number, count: number): number {
  if (count <= 0 || city.exemption <= 0) return 0;
  const p = periods === 260 ? d.city_daily_exemption_days : periods;
  return cents(cents(city.exemption / p) * count);
}

export function miCity(d: MiData, id: string | undefined): MiCity | null {
  if (!id || id === 'none') return null;
  return d.cities.find((c) => c.id === id) ?? null;
}

/** Rate withheld for the home city when the employee also has the work city withheld. */
export function miHomeRateWithWorkCity(home: MiCity, work: MiCity): number {
  return r6(Math.max(home.resident_rate - work.nonresident_rate, home.nonresident_rate));
}

export function miCityTaxes(d: MiData, wagesPerPeriod: number, periods: number, homeId: string | undefined, workId: string | undefined, count: number): LocalWithholding[] {
  const home = miCity(d, homeId);
  let work = miCity(d, workId);
  if (home && work && home.id === work.id) work = null;
  const lines: LocalWithholding[] = [];
  const line = (city: MiCity, rate: number, kind: string, note: string): LocalWithholding => {
    const ex = miCityExemption(d, city, periods, count);
    const taxable = clamp0(wagesPerPeriod - ex);
    const amount = cents(taxable * rate);
    return {
      key: `mi_${city.id}`,
      label: `${city.name} city income tax (${kind})`,
      amount,
      note,
      steps: [
        { label: 'Wages this pay period', value: cents(wagesPerPeriod) },
        { label: city.exemption > 0 ? `City exemptions: ${count} × $${city.exemption.toLocaleString('en-US')} ÷ ${periods === 260 ? d.city_daily_exemption_days : periods}` : 'City exemptions (none for withholding)', value: ex },
        { label: 'Taxable wages', value: cents(taxable) },
        { label: `× ${pct(rate)}`, value: amount },
      ],
    };
  };
  if (work) {
    lines.push(line(work, work.nonresident_rate, 'nonresident', `${pct(work.nonresident_rate)} nonresident rate, assuming all your work is done in ${work.name}.`));
  }
  if (home) {
    if (work) {
      const rate = miHomeRateWithWorkCity(home, work);
      lines.push(line(home, rate, 'resident', `${pct(home.resident_rate)} resident rate less ${work.name}'s ${pct(work.nonresident_rate)} nonresident rate, not below ${pct(home.nonresident_rate)}.`));
    } else {
      lines.push(line(home, home.resident_rate, 'resident', `${pct(home.resident_rate)} resident rate on all wages.`));
    }
  }
  return lines;
}

function cityOptions(d: MiData, noneLabel: string) {
  return [{ value: 'none', label: noneLabel }, ...d.cities.map((c) => ({ value: c.id, label: c.name }))];
}

export const michigan: StateModule = {
  code: 'MI',
  name: 'Michigan',
  method: 'Treasury Form 446 flat-rate withholding',
  formName: 'MI-W4',
  years: [2027, 2026],
  inputs: (year): StateInputDef[] => {
    const d = MI_DATA[year].data;
    return [
      { id: 'exemptions', label: 'MI-W4 personal and dependent exemptions (line 6)', type: 'number', default: 1, min: 0, step: 1, help: '1 for yourself, 1 for a spouse who does not claim their own, plus 1 per dependent.' },
      { id: 'extra', label: 'Additional MI withholding per paycheck (MI-W4 line 7)', type: 'number', default: 0, min: 0, step: 1 },
      { id: 'homeCity', label: 'City you live in', type: 'select', default: 'none', options: cityOptions(d, 'None (no city income tax)'), help: 'Only Michigan cities that levy an income tax are listed. Residents pay the resident rate on all wages.' },
      { id: 'workCity', label: 'City you work in', type: 'select', default: 'none', options: cityOptions(d, 'None (no city income tax)'), help: 'Nonresidents working in a taxing city pay its nonresident rate. Assumes all your work is done in this city.' },
      { id: 'cityExemptions', label: 'City exemptions (city W-4)', type: 'number', default: 1, min: 0, step: 1, help: 'Usually the same count as your MI-W4. With no city W-4 on file, employers withhold with no exemptions.' },
    ];
  },
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    return miWithholding(
      MI_DATA[ctx.year].data,
      ctx.wagesPerPeriod,
      ctx.periods,
      Math.max(0, Math.floor(num(ctx.inputs.exemptions, 1))),
      Math.max(0, num(ctx.inputs.extra, 0)),
    );
  },
  localTaxes(ctx) {
    return miCityTaxes(
      MI_DATA[ctx.year].data,
      ctx.wagesPerPeriod,
      ctx.periods,
      String(ctx.inputs.homeCity ?? 'none'),
      String(ctx.inputs.workCity ?? 'none'),
      Math.max(0, Math.floor(num(ctx.inputs.cityExemptions, 1))),
    );
  },
  supplementalRate: (year) => MI_DATA[year].data.supplemental_rate,
  leavePrograms: () => [],
  meta: (year) => [MI_DATA[year].meta],
};
