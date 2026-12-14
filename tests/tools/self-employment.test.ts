/** Self-employment tax (Schedule SE regular method) and Additional Medicare on SE income, 2027. */
import { describe, expect, it } from 'vitest';
import { federalData, ficaData } from '../../src';
import {
  compareW2vs1099,
  quarterlyPayment,
  selfEmploymentTax,
  seIncomeTaxEstimate,
  type SelfEmploymentData,
} from '../../src/tools/self-employment';
import seFile from '../../data/self-employment/2027.json';

const f = ficaData(2027).data;
const fed = federalData(2027).data;
const se = seFile.data as SelfEmploymentData;

describe('selfEmploymentTax', () => {
  it('$60,000 profit, single: 55,410 × 12.4% = 6,870.84; × 2.9% = 1,606.89; total 8,477.73', () => {
    const r = selfEmploymentTax(se, f, { netProfit: 60000, status: 'single' });
    expect(r.netEarnings).toBe(55410);
    expect(r.socialSecurity).toBe(6870.84);
    expect(r.medicare).toBe(1606.89);
    expect(r.seTax).toBe(8477.73);
    expect(r.deduction).toBe(4238.87); // 8,477.73 ÷ 2 = 4,238.865, half-cent rounded up
    expect(r.additionalMedicare).toBe(0);
  });
  it('$300,000 profit, single: SS capped at 192,300 → 23,845.20; Medicare 8,034.45; Add. Medicare (277,050 − 200,000) × 0.9% = 693.45', () => {
    const r = selfEmploymentTax(se, f, { netProfit: 300000, status: 'single' });
    expect(r.netEarnings).toBe(277050);
    expect(r.socialSecurity).toBe(23845.2);
    expect(r.medicare).toBe(8034.45);
    expect(r.additionalMedicare).toBe(693.45);
    expect(r.total).toBe(32573.1);
  });
  it('married filing jointly uses the $250,000 threshold: (277,050 − 250,000) × 0.9% = 243.45', () => {
    expect(selfEmploymentTax(se, f, { netProfit: 300000, status: 'mfj' }).additionalMedicare).toBe(243.45);
  });
  it('W-2 wages of $150,000 shrink the room: SS on 42,300 = 5,245.20; Add. Medicare (92,350 − 50,000) × 0.9% = 381.15', () => {
    const r = selfEmploymentTax(se, f, { netProfit: 100000, w2SsWages: 150000, w2MedicareWages: 150000, status: 'single' });
    expect(r.ssRoom).toBe(42300);
    expect(r.socialSecurity).toBe(5245.2);
    expect(r.medicare).toBe(2678.15);
    expect(r.additionalMedicare).toBe(381.15);
  });
  it('half-cents round up: (83,115 − 50,000) × 0.9% = 298.035 → 298.04', () => {
    const r = selfEmploymentTax(se, f, { netProfit: 90000, w2SsWages: 150000, w2MedicareWages: 150000, status: 'single' });
    expect(r.additionalMedicare).toBe(298.04);
  });
  it('net earnings under $400 owe no SE tax ($400 × 92.35% = 369.40)', () => {
    const r = selfEmploymentTax(se, f, { netProfit: 400, status: 'single' });
    expect(r.belowMinimum).toBe(true);
    expect(r.total).toBe(0);
  });
});

describe('estimates and comparison', () => {
  it('income tax estimate, $60,000 single: AGI 60,000 − 4,238.87; − 16,600 → about 4,443 of tax', () => {
    const s = selfEmploymentTax(se, f, { netProfit: 60000, status: 'single' });
    const e = seIncomeTaxEstimate(fed, s, { netProfit: 60000, status: 'single' })!;
    expect(e.standardDeduction).toBe(16600);
    // 1,280 + 12% × (39,161.13 − 12,800) = 4,443.34
    expect(e.incomeTax).toBeCloseTo(4443.34, 0);
    expect(seIncomeTaxEstimate(fed, s, { netProfit: 60000, status: 'mfs' })).toBeNull();
  });
  it('side business with a W-2 job: tax on the profit alone is 45,956.11 − 24,375 = 21,581.11', () => {
    const input = { netProfit: 90000, w2SsWages: 150000, w2MedicareWages: 150000, status: 'single' as const };
    const s = selfEmploymentTax(se, f, input);
    expect(s.total).toBe(7953.58); // 5,245.20 + 2,410.34 + 298.04
    const e = seIncomeTaxEstimate(fed, s, { netProfit: 90000, w2Wages: 150000, status: 'single' })!;
    // all income: 240,000 − 3,827.77 − 16,600 = 219,572.23 → 1,280 + 4,707 + 12,562 + 23,808 + 32% × 11,247.23
    expect(e.incomeTax).toBe(45956.11);
    // W-2 alone: 150,000 − 16,600 = 133,400 → 1,280 + 4,707 + 12,562 + 24% × 24,275 = 24,375
    expect(e.w2OnlyTax).toBe(24375);
    expect(e.taxOnProfit).toBe(21581.11);
    expect(quarterlyPayment(s.total + e.taxOnProfit)).toBe(7383.67);
  });
  it('no W-2 wages: the tax on the profit is all of the income tax', () => {
    const s = selfEmploymentTax(se, f, { netProfit: 40000, status: 'single' });
    const e = seIncomeTaxEstimate(fed, s, { netProfit: 40000, status: 'single' })!;
    expect(e.w2OnlyTax).toBe(0);
    expect(e.taxOnProfit).toBe(e.incomeTax);
  });
  it('1099 vs W-2 rounds half-cents up: $602.50 → employee FICA 37.36 + 8.74 = 46.10', () => {
    expect(compareW2vs1099(se, f, 602.5).employeeFica).toBe(46.1);
  });
  it('$1 over the minimum, very large profit and married filing separately stay finite', () => {
    expect(selfEmploymentTax(se, f, { netProfit: 434, status: 'single' }).seTax).toBe(61.32); // 400.80 × 15.3%
    const r = selfEmploymentTax(se, f, { netProfit: 10_000_000, status: 'mfs' });
    expect(r.socialSecurity).toBe(23845.2);
    expect(r.additionalMedicare).toBe(81990); // (9,235,000 − 125,000) × 0.9%
    expect(Number.isFinite(r.effectiveRate)).toBe(true);
  });
  it('1099 vs W-2 at $60,000: employee FICA 4,590 vs SE tax 8,477.73', () => {
    const c = compareW2vs1099(se, f, 60000);
    expect(c.employeeFica).toBe(4590);
    expect(c.employerFica).toBe(4590);
    expect(c.seTotal).toBe(8477.73);
    expect(c.extra).toBe(3887.73);
  });
  it('quarterly payment is a quarter of the year', () => {
    expect(quarterlyPayment(8477.73)).toBe(2119.43);
  });
});
