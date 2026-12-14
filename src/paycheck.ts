/**
 * Gross-to-net paycheck calculation.
 * Runs entirely in the browser; nothing here performs I/O.
 */
import { cents, clamp0, PERIODS_PER_YEAR } from './money';
import type { FilingStatus, Line, PayFrequency, TaxYear } from './types';
import { federalData, ficaData } from './data';
import { supplementalFlat, worksheet1A, type W4Input } from './federal/worksheet1a';
import { annualIncomeTax, standardDeduction } from './federal/annual';
import { ficaAnnual, ficaForPeriod } from './fica';
import { leaveAnnual, leaveForPeriod } from './leave';
import { obbbaEstimate, type ObbbaResult } from './obbba';
import { getStateModule } from './state/registry';
import type { LocalWithholding, StateInputValue } from './state/types';

export interface PaycheckInput {
  year: TaxYear;
  frequency: PayFrequency;
  payType: 'salary' | 'hourly';
  /** Salary amount, per year or per pay period (see salaryPer). */
  salary?: number;
  salaryPer?: 'year' | 'period';
  hourlyRate?: number;
  /** Regular hours per pay period. */
  hours?: number;
  /** Overtime hours per pay period, paid at overtimeMultiplier. */
  overtimeHours?: number;
  overtimeMultiplier?: number;
  /** Double-time hours per pay period (e.g. California daily double time). */
  doubleTimeHours?: number;
  /** Reported tips per pay period (part of taxable wages). */
  tips?: number;
  /** One-off supplemental pay (bonus, commission) in this paycheck. */
  supplemental?: { amount: number; method: 'flat' | 'aggregate' };
  w4: W4Input;
  /** Pre-tax deductions per pay period. */
  pretax?: { retirement?: number; hsa?: number; fsa?: number; section125?: number };
  /** Roth 401(k) per pay period (after tax). */
  roth?: number;
  /** Other after-tax deductions per pay period. */
  posttax?: number;
  state?: { code: string; inputs: Record<string, StateInputValue> } | null;
  obbba?: {
    /** "I entered this on my W-4 Step 4(b) worksheet" — only then does withholding drop. */
    onW4: boolean;
    /** Override the annual qualified tips (default: tips per period × periods). */
    tipsAnnual?: number;
    /** Override the annual FLSA overtime premium (default: overtime hours × rate × 0.5 × periods). */
    overtimePremiumAnnual?: number;
  };
}

export interface PaycheckResult {
  year: TaxYear;
  periods: number;
  frequency: PayFrequency;
  lines: Line[];
  gross: { perPeriod: number; annual: number };
  net: { perPeriod: number; annual: number };
  totalTaxes: { perPeriod: number; annual: number };
  effectiveRate: number;
  marginalRate: number;
  federalSteps: { label: string; value: number }[];
  stateSteps: { label: string; value: number | string }[];
  stateCode: string | null;
  stateModelled: boolean;
  obbba: ObbbaResult | null;
  filingEstimate: {
    taxableIncome: number;
    estimatedTax: number;
    withheld: number;
    /** Positive = likely refund; negative = likely to owe. */
    difference: number;
    obbbaDeduction: number;
  };
  notes: string[];
}

interface Core {
  gross: number;
  regularPay: number;
  overtimePay: number;
  doubleTimePay: number;
  tips: number;
  supplemental: number;
  fitWages: number;
  ficaWages: number;
  stateWages: number;
  fit: number;
  state: number;
  stateSteps: { label: string; value: number | string }[];
  fedSteps: { label: string; value: number }[];
  locals: LocalWithholding[];
}

function statusOf(w4: W4Input): FilingStatus {
  return w4.form === '2020' ? w4.filingStatus : w4.married ? 'mfj' : 'single';
}

/** One paycheck's wages and income-tax withholding. `extraGross` is used for the marginal-rate probe. */
function corePaycheck(input: PaycheckInput, withSupplemental: boolean, extraGross = 0, obbbaW4Deduction = 0): Core {
  const periods = PERIODS_PER_YEAR[input.frequency];
  const fed = federalData(input.year).data;
  let regularPay = 0;
  let overtimePay = 0;
  let doubleTimePay = 0;
  if (input.payType === 'salary') {
    const s = clamp0(input.salary ?? 0);
    regularPay = input.salaryPer === 'period' ? s : s / periods;
  } else {
    const rate = clamp0(input.hourlyRate ?? 0);
    regularPay = rate * clamp0(input.hours ?? 0);
    overtimePay = rate * (input.overtimeMultiplier ?? 1.5) * clamp0(input.overtimeHours ?? 0);
    doubleTimePay = rate * 2 * clamp0(input.doubleTimeHours ?? 0);
  }
  regularPay += extraGross;
  const tips = clamp0(input.tips ?? 0);
  const supplemental = withSupplemental ? clamp0(input.supplemental?.amount ?? 0) : 0;
  const regularGross = regularPay + overtimePay + doubleTimePay + tips;
  const gross = regularGross + supplemental;

  const p = input.pretax ?? {};
  const retirement = clamp0(p.retirement ?? 0);
  const hsa = clamp0(p.hsa ?? 0);
  const fsa = clamp0(p.fsa ?? 0);
  const s125 = clamp0(p.section125 ?? 0);
  const fitWages = clamp0(gross - retirement - hsa - fsa - s125);
  const ficaWages = clamp0(gross - hsa - fsa - s125);

  // Federal income tax.
  let w4 = input.w4;
  if (obbbaW4Deduction > 0 && w4.form === '2020') {
    w4 = { ...w4, step4b: w4.step4b + obbbaW4Deduction };
  }
  const regularFitWages = clamp0(fitWages - supplemental);
  let fit: number;
  let fedSteps: { label: string; value: number }[];
  if (supplemental > 0 && input.supplemental?.method === 'flat') {
    const reg = worksheet1A(fed, w4, regularFitWages, periods);
    const sup = w4.exempt ? 0 : supplementalFlat(fed, supplemental);
    fit = cents(reg.withholding + sup);
    fedSteps = [...reg.steps, { label: `Supplemental pay withheld at the flat ${fed.supplemental.flat_rate * 100}% rate`, value: sup }];
  } else {
    // Aggregate method: withhold on regular + supplemental as a single payment.
    const r = worksheet1A(fed, w4, fitWages, periods);
    fit = r.withholding;
    fedSteps = r.steps;
  }

  // State income tax.
  let state = 0;
  let stateWages = 0;
  let stateSteps: { label: string; value: number | string }[] = [];
  const mod = input.state ? getStateModule(input.state.code) : null;
  if (mod && input.state && mod.years.includes(input.year)) {
    const rules = mod.wageRules(input.year);
    stateWages = clamp0(
      gross - (rules.excludes401k ? retirement : 0) - (rules.excludesHsa ? hsa : 0) - (rules.excludesSection125 ? fsa + s125 : 0),
    );
    const ctxBase = { year: input.year, periods, inputs: input.state.inputs, federalStatus: statusOf(input.w4) };
    const supRate = mod.supplementalRate(input.year);
    if (supplemental > 0 && input.supplemental?.method === 'flat' && supRate !== null) {
      const reg = mod.withholding({ ...ctxBase, wagesPerPeriod: clamp0(stateWages - supplemental) });
      const sup = cents(supplemental * supRate);
      state = cents(reg.amount + sup);
      stateSteps = [...reg.steps, { label: `Supplemental pay at the state flat rate of ${(supRate * 100).toFixed(2)}%`, value: sup }];
    } else {
      const r = mod.withholding({ ...ctxBase, wagesPerPeriod: stateWages });
      state = r.amount;
      stateSteps = r.steps;
    }
  }

  // Local taxes, on the whole paycheck including any supplemental pay.
  let locals: LocalWithholding[] = [];
  if (mod && input.state && mod.years.includes(input.year) && mod.localTaxes) {
    locals = mod.localTaxes({
      year: input.year,
      periods,
      inputs: input.state.inputs,
      federalStatus: statusOf(input.w4),
      wagesPerPeriod: stateWages,
      grossPerPeriod: gross,
      ficaWagesPerPeriod: ficaWages,
    });
  }

  return { gross, regularPay, overtimePay, doubleTimePay, tips, supplemental, fitWages, ficaWages, stateWages, fit, state, stateSteps, fedSteps, locals };
}

export function calculatePaycheck(input: PaycheckInput): PaycheckResult {
  const periods = PERIODS_PER_YEAR[input.frequency];
  const fed = federalData(input.year).data;
  const fica = ficaData(input.year).data;
  const status = statusOf(input.w4);
  const notes: string[] = [];
  const mod = input.state ? getStateModule(input.state.code) : null;
  const stateModelled = !!(mod && mod.years.includes(input.year));

  // OBBBA amounts (annual).
  const rate = input.payType === 'hourly' ? clamp0(input.hourlyRate ?? 0) : 0;
  const tipsAnnual = input.obbba?.tipsAnnual ?? clamp0(input.tips ?? 0) * periods;
  const otMultiplier = input.overtimeMultiplier ?? 1.5;
  const otPremiumAnnual =
    input.obbba?.overtimePremiumAnnual ??
    (input.payType === 'hourly' && otMultiplier >= 1.5 ? clamp0(input.overtimeHours ?? 0) * rate * 0.5 * periods : 0);

  // First pass without any OBBBA W-4 adjustment, to size the deduction.
  const base = corePaycheck(input, false);
  const annualFitWagesBase = base.fitWages * periods + clamp0(input.supplemental?.amount ?? 0);
  const otherIncome = input.w4.form === '2020' ? input.w4.step4a : 0;
  const extraDeductions = input.w4.form === '2020' ? input.w4.step4b : 0;
  const magi = annualFitWagesBase + otherIncome;
  const taxableBefore = clamp0(magi - standardDeduction(fed, status) - extraDeductions);
  const obbba =
    tipsAnnual > 0 || otPremiumAnnual > 0
      ? obbbaEstimate(fed, { year: input.year, status, magi, tips: tipsAnnual, overtimePremium: otPremiumAnnual, taxableIncomeBefore: taxableBefore })
      : null;
  const w4Deduction = input.obbba?.onW4 && obbba ? obbba.totalDeduction : 0;
  if (input.obbba?.onW4 && input.w4.form !== '2020') {
    notes.push('The tips/overtime W-4 adjustment needs a 2020-or-later Form W-4, so withholding was not changed.');
  }

  const reg = corePaycheck(input, false, 0, w4Deduction);
  const hasSup = clamp0(input.supplemental?.amount ?? 0) > 0;
  const cur = hasSup ? corePaycheck(input, true, 0, w4Deduction) : reg;

  // Annual wages and taxes.
  const annualGross = reg.gross * periods + cur.supplemental;
  const annualFitWages = reg.fitWages * periods + cur.supplemental;
  const annualFicaWages = reg.ficaWages * periods + cur.supplemental;
  const annualFit = cents(reg.fit * (periods - 1) + cur.fit);
  const annualState = cents(reg.state * (periods - 1) + cur.state);
  const ficaYear = ficaAnnual(fica, annualFicaWages);
  const ficaPeriod = ficaForPeriod(fica, cur.ficaWages, 0);

  const lines: Line[] = [];
  const add = (key: string, label: string, perPeriod: number, annual: number, note?: string) => {
    lines.push({ key, label, perPeriod: cents(perPeriod), annual: cents(annual), ...(note ? { note } : {}) });
  };

  add('gross', 'Gross pay', cur.gross, annualGross);
  const p = input.pretax ?? {};
  if (p.retirement) add('retirement', '401(k)/403(b) (pre-tax)', p.retirement, p.retirement * periods);
  if (p.hsa) add('hsa', 'HSA', p.hsa, p.hsa * periods);
  if (p.fsa) add('fsa', 'FSA', p.fsa, p.fsa * periods);
  if (p.section125) add('section125', 'Medical, dental and vision premiums', p.section125, p.section125 * periods);

  add('fit', 'Federal income tax', cur.fit, annualFit);
  add(
    'ss',
    'Social Security',
    ficaPeriod.socialSecurity,
    ficaYear.socialSecurity,
    annualFicaWages > fica.social_security.wage_base
      ? `Stops once your wages for the year pass $${fica.social_security.wage_base.toLocaleString('en-US')}.`
      : undefined,
  );
  add('medicare', 'Medicare', ficaPeriod.medicare, ficaYear.medicare);
  if (ficaYear.additionalMedicare > 0 || ficaPeriod.additionalMedicare > 0) {
    add(
      'addl_medicare',
      'Additional Medicare',
      ficaPeriod.additionalMedicare,
      ficaYear.additionalMedicare,
      `0.9% withheld on wages over $${fica.additional_medicare.withholding_threshold.toLocaleString('en-US')} in the year.`,
    );
  }

  if (stateModelled && mod) {
    if (mod.hasIncomeTax !== false) add('state', `${mod.name} income tax`, cur.state, annualState);
    for (const loc of cur.locals) {
      const regAmt = reg.locals.find((l) => l.key === loc.key)?.amount ?? 0;
      add(`local_${loc.key}`, loc.label, loc.amount, regAmt * (periods - 1) + loc.amount, loc.note);
    }
    for (const prog of mod.leavePrograms(input.year, input.state?.inputs)) {
      add(
        `leave_${prog.short_name}`,
        prog.short_name,
        leaveForPeriod(prog, cur.ficaWages, 0),
        leaveAnnual(prog, annualFicaWages),
        prog.wage_cap === null ? 'No wage cap.' : `On wages up to $${prog.wage_cap.toLocaleString('en-US')} a year.`,
      );
    }
  } else if (input.state?.code) {
    notes.push(`State and local taxes for ${input.state.code} are not included yet. The result shows federal taxes only.`);
  }

  if (input.roth) add('roth', 'Roth 401(k) (after tax)', input.roth, input.roth * periods);
  if (input.posttax) add('posttax', 'Other after-tax deductions', input.posttax, input.posttax * periods);

  const taxKeys = (k: string) => k === 'fit' || k === 'ss' || k === 'medicare' || k === 'addl_medicare' || k === 'state' || k.startsWith('leave_') || k.startsWith('local_');
  const deductionKeys = (k: string) => k !== 'gross' && k !== 'net';
  const totalTaxPeriod = lines.filter((l) => taxKeys(l.key)).reduce((a, l) => a + l.perPeriod, 0);
  const totalTaxAnnual = lines.filter((l) => taxKeys(l.key)).reduce((a, l) => a + l.annual, 0);
  const netPeriod = cur.gross - lines.filter((l) => deductionKeys(l.key)).reduce((a, l) => a + l.perPeriod, 0);
  const netAnnual = annualGross - lines.filter((l) => deductionKeys(l.key)).reduce((a, l) => a + l.annual, 0);
  add('net', 'Take-home pay', netPeriod, netAnnual);

  // Marginal rate: extra tax on $100 more of annual regular pay.
  const probe = corePaycheck(input, false, 100 / periods, w4Deduction);
  const probeFica = ficaAnnual(fica, probe.ficaWages * periods + cur.supplemental);
  const probeLeave = stateModelled && mod
    ? mod.leavePrograms(input.year, input.state?.inputs).reduce((a, prog) => a + leaveAnnual(prog, probe.ficaWages * periods + cur.supplemental), 0)
    : 0;
  const leaveNow = stateModelled && mod ? mod.leavePrograms(input.year, input.state?.inputs).reduce((a, prog) => a + leaveAnnual(prog, annualFicaWages), 0) : 0;
  const sumLocals = (c: Core) => c.locals.reduce((a, l) => a + l.amount, 0);
  const localNow = sumLocals(reg) * (periods - 1) + sumLocals(cur);
  const probeLocal = sumLocals(probe) * (periods - 1) + (hasSup ? sumLocals(cur) - sumLocals(reg) + sumLocals(probe) : sumLocals(probe));
  const probeTotal =
    probe.fit * (periods - 1) + (hasSup ? cur.fit - reg.fit + probe.fit : probe.fit) +
    (probe.state * (periods - 1) + (hasSup ? cur.state - reg.state + probe.state : probe.state)) +
    probeFica.socialSecurity + probeFica.medicare + probeFica.additionalMedicare + probeLeave + probeLocal;
  const nowTotal = annualFit + annualState + ficaYear.socialSecurity + ficaYear.medicare + ficaYear.additionalMedicare + leaveNow + localNow;
  const marginalRate = Math.max(0, Math.round(((probeTotal - nowTotal) / 100) * 1000) / 1000);

  // Estimated federal tax at filing (labelled as an estimate on every page).
  const obbbaDeduction = obbba?.totalDeduction ?? 0;
  const taxableIncome = clamp0(
    annualFitWages + otherIncome - standardDeduction(fed, status) - extraDeductions - (input.obbba?.onW4 ? 0 : obbbaDeduction),
  );
  const credits = input.w4.form === '2020' ? input.w4.step3 : 0;
  const estimatedTax = clamp0(annualIncomeTax(fed, status, taxableIncome) - credits);

  return {
    year: input.year,
    periods,
    frequency: input.frequency,
    lines,
    gross: { perPeriod: cents(cur.gross), annual: cents(annualGross) },
    net: { perPeriod: cents(netPeriod), annual: cents(netAnnual) },
    totalTaxes: { perPeriod: cents(totalTaxPeriod), annual: cents(totalTaxAnnual) },
    effectiveRate: annualGross > 0 ? Math.round((totalTaxAnnual / annualGross) * 1000) / 1000 : 0,
    marginalRate,
    federalSteps: cur.fedSteps,
    stateSteps: cur.stateSteps,
    stateCode: input.state?.code ?? null,
    stateModelled,
    obbba,
    filingEstimate: {
      taxableIncome: cents(taxableIncome),
      estimatedTax: cents(estimatedTax),
      withheld: annualFit,
      difference: cents(annualFit - estimatedTax),
      obbbaDeduction,
    },
    notes,
  };
}
