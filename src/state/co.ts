/**
 * Colorado: DR 1098, Colorado Withholding Worksheet for Employers, implemented line by line.
 *
 * 2027 (DR 1098, 11/17/26) – graduated withholding table:
 *   1c = wages this period × pay periods.
 *   1d = DR 0004 Line 2 if the employee filed a DR 0004 (an entry of zero counts); otherwise the
 *        default allowance for the W-4 Step 1(c) filing status: $11,000 MFJ / QSS, $5,500 single / MFS,
 *        $8,500 head of household.
 *   1e = 1c − 1d, not below zero.
 *   2  = Column D + (1e − Column B) × Column E for the row where 1e is "at least" Column B.
 *        Column B is used exactly as printed ($25,001, $100,001 …), so line 2b subtracts the printed
 *        Column B, not the previous bracket ceiling.
 *   3b = 2 − DR 0004 Line 3 Tax Credit Allowance, not below zero.
 *   3c = 3b ÷ pay periods; 3e = 3c + DR 0004 Line 4 additional withholding.
 * 2026 (DR 1098, 10/21/25) – flat 4.40%:
 *   2b = 1c − allowance (DR 0004 Line 2, or $11,000 MFJ / QSS and $5,500 for every other status),
 *   2c = 2b × 4.40%, 2d = 2c ÷ pay periods, 2f = 2d + DR 0004 Line 3 additional withholding.
 *   The flat rate is stored as a one-row table so one routine serves both years.
 * DR 1098 prints no rounding step; the result is rounded to cents only.
 * The pay-period table is the standard 1/2/4/12/24/26/52/260, which matches the engine's.
 *
 * Local taxes: occupational privilege taxes (OPT) in Denver, Greenwood Village, Sheridan and Glendale
 * (Aurora repealed its OPT from 1 Jan 2025). Each is a fixed monthly employee amount owed once monthly
 * wages reach the city's threshold. It is converted to the pay period as monthly amount × 12 ÷ periods,
 * and the threshold is tested on gross pay × periods ÷ 12.
 *
 * Leave: Colorado FAMLI, employee share (50% of the premium) up to the Social Security wage base.
 * Colorado has no flat supplemental rate: bonuses use the same DR 1098 calculation.
 */
import co2026 from '../../data/states/co/2026.json';
import co2027 from '../../data/states/co/2027.json';
import famli2026 from '../../data/leave-programs/co-famli/2026.json';
import famli2027 from '../../data/leave-programs/co-famli/2027.json';
import { applyRateTable, cents, clamp0 } from '../money';
import type { LeaveProgramData } from '../leave';
import type { DataFile, FilingStatus, RateTable, TaxYear } from '../types';
import { num, type LocalWithholding, type StateInputValue, type StateModule } from './types';

export interface CoOptCity {
  key: string;
  name: string;
  employee_monthly: number;
  employer_monthly: number;
  /** Monthly wage threshold, or null when the city states none. */
  monthly_threshold: number | null;
  /** 'at_least' = wages ≥ threshold; 'more_than' = wages > threshold; 'none' = always applies. */
  threshold_test: 'at_least' | 'more_than' | 'none';
  /** false when the tax has been repealed. */
  active: boolean;
  /** false when the figure could not be re-checked on the city's own site. */
  verified: boolean;
  source_url: string;
  note: string;
}

export interface CoData {
  method: 'flat' | 'graduated';
  /** DR 1098 withholding table: over = Column B, base = Column D, rate = Column E. */
  brackets: RateTable;
  /** Default annual allowance by W-4 Step 1(c) filing status when no DR 0004 Line 2 is given. */
  allowance: Record<FilingStatus, number>;
  /** true when the DR 0004 has a Line 3 Tax Credit Allowance (2027 on). */
  tax_credit_allowance: boolean;
  minimum_wage: number;
  minimum_wage_note: string;
  opt: CoOptCity[];
}

export const CO_DATA: Record<TaxYear, DataFile<CoData>> = {
  2026: co2026 as DataFile<CoData>,
  2027: co2027 as DataFile<CoData>,
};
export const CO_FAMLI: Record<TaxYear, DataFile<LeaveProgramData>> = {
  2026: famli2026 as DataFile<LeaveProgramData>,
  2027: famli2027 as DataFile<LeaveProgramData>,
};

const STATUS_LABEL: Record<FilingStatus, string> = {
  single: 'single / married filing separately',
  mfj: 'married filing jointly',
  hoh: 'head of household',
};

export interface CoOptions {
  /** W-4 Step 1(c) filing status (used only when no DR 0004 Line 2 amount applies). */
  status: FilingStatus;
  /** DR 0004 Line 2 amount, or null when the employee did not file a DR 0004 (or left Line 2 blank). */
  dr0004Line2: number | null;
  /** DR 0004 Line 3 Tax Credit Allowance (2027 on). */
  taxCredit: number;
  /** Additional withholding per pay period. */
  extra: number;
}

export function coWithholding(d: CoData, wagesPerPeriod: number, periods: number, o: CoOptions) {
  const annual = wagesPerPeriod * periods;
  const allowance = o.dr0004Line2 !== null ? o.dr0004Line2 : d.allowance[o.status];
  const adjusted = clamp0(annual - allowance);
  const tentative = applyRateTable(d.brackets, adjusted);
  const credit = d.tax_credit_allowance ? o.taxCredit : 0;
  const net = clamp0(tentative - credit);
  const perPeriod = net / periods;
  const amount = cents(perPeriod + o.extra);
  const graduated = d.method === 'graduated';
  const steps: { label: string; value: number | string }[] = [
    { label: `Annual wages (× ${periods} pay periods)`, value: cents(annual) },
    {
      label: o.dr0004Line2 !== null ? 'DR 0004 Line 2 allowance' : `Allowance for W-4 status: ${STATUS_LABEL[o.status]}`,
      value: allowance,
    },
    { label: graduated ? 'Adjusted annual wages (line 1e)' : 'Taxable wages (line 2b)', value: cents(adjusted) },
    {
      label: graduated ? 'Tentative withholding from the DR 1098 table (line 2)' : `× ${(d.brackets[0]!.rate * 100).toFixed(2)}% (line 2c)`,
      value: cents(tentative),
    },
  ];
  if (d.tax_credit_allowance && credit) steps.push({ label: 'DR 0004 Line 3 tax credit allowance', value: credit }, { label: 'Net withholding (line 3b)', value: cents(net) });
  steps.push({ label: 'Divided by pay periods', value: cents(perPeriod) });
  if (o.extra) steps.push({ label: 'DR 0004 additional withholding', value: o.extra });
  return { amount, steps };
}

/** Occupational privilege tax for one pay period, or null when none is owed. */
export function coOptForPeriod(city: CoOptCity, grossPerPeriod: number, periods: number): number | null {
  if (!city.active || city.employee_monthly <= 0 || grossPerPeriod <= 0) return null;
  const monthlyWages = (grossPerPeriod * periods) / 12;
  if (city.monthly_threshold !== null) {
    if (city.threshold_test === 'at_least' && monthlyWages < city.monthly_threshold) return null;
    if (city.threshold_test === 'more_than' && monthlyWages <= city.monthly_threshold) return null;
  }
  return cents((city.employee_monthly * 12) / periods);
}

function bool(v: StateInputValue | undefined): boolean {
  return v === true || v === 'true' || v === 1 || v === '1';
}

export const colorado: StateModule = {
  code: 'CO',
  name: 'Colorado',
  method: 'DR 1098 Colorado Withholding Worksheet for Employers',
  formName: 'DR 0004',
  years: [2027, 2026],
  inputs: (year) => {
    const d = CO_DATA[year].data;
    return [
      {
        id: 'useDr0004',
        label: 'I filed a Colorado DR 0004 with a Line 2 amount',
        type: 'checkbox',
        default: false,
        help: 'Optional. Without one, your employer uses an allowance based on the filing status on your federal W-4.',
      },
      { id: 'dr0004Line2', label: 'DR 0004 Line 2 allowance (per year)', type: 'number', default: 0, min: 0, step: 100, help: 'Used only if the box above is ticked. An entry of zero counts.' },
      ...(d.tax_credit_allowance
        ? [{ id: 'taxCredit', label: 'DR 0004 Line 3 tax credit allowance (per year)', type: 'number' as const, default: 0, min: 0, step: 50 }]
        : []),
      { id: 'extra', label: `Additional CO withholding per paycheck (DR 0004 Line ${d.tax_credit_allowance ? 4 : 3})`, type: 'number', default: 0, min: 0, step: 1 },
      {
        id: 'city',
        label: 'City you work in',
        type: 'select',
        default: 'none',
        options: [
          { value: 'none', label: 'Another Colorado city (no occupational privilege tax)' },
          ...d.opt.map((c) => ({ value: c.key, label: c.active ? c.name : `${c.name} (OPT repealed)` })),
        ],
        help: 'Denver, Greenwood Village, Sheridan and Glendale charge a monthly occupational privilege tax where you work.',
      },
      {
        id: 'famli',
        label: 'FAMLI premium',
        type: 'select',
        default: 'employee_share',
        options: [
          { value: 'employee_share', label: 'Employer deducts the employee share (50%)' },
          { value: 'employer_pays', label: 'Employer pays the whole premium / not covered' },
        ],
      },
    ];
  },
  wageRules: () => ({ excludes401k: true, excludesHsa: true, excludesSection125: true }),
  withholding(ctx) {
    const d = CO_DATA[ctx.year].data;
    return coWithholding(d, ctx.wagesPerPeriod, ctx.periods, {
      status: ctx.federalStatus,
      dr0004Line2: bool(ctx.inputs.useDr0004) ? Math.max(0, num(ctx.inputs.dr0004Line2, 0)) : null,
      taxCredit: Math.max(0, num(ctx.inputs.taxCredit, 0)),
      extra: Math.max(0, num(ctx.inputs.extra, 0)),
    });
  },
  supplementalRate: () => null,
  leavePrograms: (year, inputs) => (String(inputs?.famli ?? 'employee_share') === 'employer_pays' ? [] : [CO_FAMLI[year].data]),
  localTaxes(ctx) {
    const d = CO_DATA[ctx.year].data;
    const key = String(ctx.inputs.city ?? 'none');
    const city = d.opt.find((c) => c.key === key);
    if (!city) return [];
    const gross = ctx.grossPerPeriod ?? ctx.wagesPerPeriod;
    const amount = coOptForPeriod(city, gross, ctx.periods);
    if (amount === null) return [];
    const out: LocalWithholding = {
      key: `co_opt_${city.key}`,
      label: `${city.name} occupational privilege tax`,
      amount,
      note: `$${city.employee_monthly.toFixed(2)} a month${city.verified ? '' : ' (not re-verified with the city)'}.`,
      steps: [
        { label: 'Employee OPT per month', value: city.employee_monthly },
        { label: `× 12 ÷ ${ctx.periods} pay periods`, value: amount },
      ],
    };
    return [out];
  },
  meta: (year) => [CO_DATA[year].meta, CO_FAMLI[year].meta],
};
