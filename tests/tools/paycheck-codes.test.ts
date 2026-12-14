/** Paycheck code helpers: FICA per paycheck with YTD, wage-base cutoff, FIT for one paycheck (2027). */
import { describe, expect, it } from 'vitest';
import { federalData, ficaData } from '../../src';
import { cents } from '../../src/money';
import {
  centsHalfUp,
  ficaPaycheck,
  ficaYearSchedule,
  firstAdditionalMedicarePaycheck,
  fitForPaycheck,
  lastSocialSecurityPaycheck,
} from '../../src/tools/paycheck-codes';

const f = ficaData(2027).data; // 6.2% to $192,300; 1.45%; 0.9% over $200,000
const fed = federalData(2027).data;

describe('ficaPaycheck', () => {
  it('$2,000 paycheck, no YTD: 124.00 + 29.00 = 153.00', () => {
    const r = ficaPaycheck(f, 2000, 0);
    expect([r.socialSecurity, r.medicare, r.additionalMedicare, r.total]).toEqual([124, 29, 0, 153]);
  });
  it('crosses the $192,300 wage base: only $1,300 is taxed for Social Security', () => {
    const r = ficaPaycheck(f, 5000, 191000);
    expect(r.ssWages).toBe(1300);
    expect(r.socialSecurity).toBe(80.6); // 1,300 × 6.2%
    expect(r.medicare).toBe(72.5); // 5,000 × 1.45%
    expect(r.ssPartial).toBe(true);
    expect(r.ssRoomAfter).toBe(0);
  });
  it('crosses $200,000: no Social Security, 0.9% on the $3,000 over', () => {
    const r = ficaPaycheck(f, 5000, 198000);
    expect(r.ssStopped).toBe(true);
    expect(r.socialSecurity).toBe(0);
    expect(r.additionalMedicare).toBe(27); // 3,000 × 0.9%
    expect(r.total).toBe(99.5);
  });
  it('fully over $200,000: Additional Medicare on the whole paycheck', () => {
    expect(ficaPaycheck(f, 5000, 250000).additionalMedicare).toBe(45);
  });
  it('half-cents round up: $602.50 × 6.2% = 37.355 → 37.36', () => {
    expect(cents(602.5 * 0.062)).toBe(37.36); // shared money.ts cents() rounds exact half-cents up
    const r = ficaPaycheck(f, 602.5, 0);
    expect(r.socialSecurity).toBe(37.36);
    expect(r.medicare).toBe(8.74); // 8.73625
    expect(r.total).toBe(46.1);
  });
  it('half-cents round up in Additional Medicare: $33,115 over the threshold × 0.9% = 298.035 → 298.04', () => {
    expect(ficaPaycheck(f, 33115, 200000).additionalMedicare).toBe(298.04);
  });
  it('zero, negative and blank-like inputs give zeros, never NaN or −0', () => {
    for (const [w, y] of [[0, 0], [-50, -10], [Number.NaN, 0]] as const) {
      const r = ficaPaycheck(f, w, y);
      expect([r.socialSecurity, r.medicare, r.additionalMedicare, r.total]).toEqual([0, 0, 0, 0]);
    }
  });
});

describe('centsHalfUp', () => {
  it('rounds exact half-cents up and everything else to the nearest cent', () => {
    expect(centsHalfUp(37.355)).toBe(37.36);
    expect(centsHalfUp(298.035)).toBe(298.04);
    expect(centsHalfUp(1.004999)).toBe(1);
    expect(centsHalfUp(-2.345)).toBe(-2.35);
    expect(Object.is(centsHalfUp(-0.001), 0)).toBe(true);
    expect(centsHalfUp(1e9 + 0.005)).toBe(1000000000.01);
  });
});

describe('where Social Security stops and Additional Medicare starts', () => {
  it('$10,000 biweekly: SS last withheld on paycheck 20 (192,300 ÷ 10,000 = 19.23), Additional Medicare from 21', () => {
    expect(lastSocialSecurityPaycheck(f, 10000, 26)).toBe(20);
    expect(firstAdditionalMedicarePaycheck(f, 10000, 26)).toBe(21);
  });
  it('$3,000 biweekly ($78,000) never reaches either', () => {
    expect(lastSocialSecurityPaycheck(f, 3000, 26)).toBeNull();
    expect(firstAdditionalMedicarePaycheck(f, 3000, 26)).toBeNull();
  });
  it('year schedule for $260,000 adds up: SS 192,300 × 6.2% = 11,922.60; Add. Medicare 60,000 × 0.9% = 540', () => {
    const rows = ficaYearSchedule(f, 10000, 26);
    const sum = (k: 'socialSecurity' | 'additionalMedicare' | 'medicare') => Math.round(rows.reduce((a, r) => a + r[k], 0) * 100) / 100;
    expect(sum('socialSecurity')).toBe(11922.6);
    expect(sum('additionalMedicare')).toBe(540);
    expect(sum('medicare')).toBe(3770); // 260,000 × 1.45%
    expect(rows[19]!.socialSecurity).toBe(142.6); // 2,300 × 6.2%
  });
  it('uneven paychecks ($200,000 ÷ 26) still add up to exactly 11,922.60 of Social Security', () => {
    const rows = ficaYearSchedule(f, 200000 / 26, 26);
    expect(Math.round(rows.reduce((a, r) => a + r.socialSecurity, 0) * 100) / 100).toBe(11922.6);
    expect(rows[25]!.socialSecurity).toBe(0);
  });
  it('paychecks are whole cents: $7,692.31 × 6.2% = 476.92, and check 25 taxes 192,300 − 24 × 7,692.31 = 7,684.56 → 476.44', () => {
    const rows = ficaYearSchedule(f, 200000 / 26, 26);
    expect(rows[0]!.socialSecurity).toBe(476.92);
    expect(rows[24]!.ytdBefore).toBe(184615.44);
    expect(rows[24]!.socialSecurity).toBe(476.44);
    expect(lastSocialSecurityPaycheck(f, 200000 / 26, 26)).toBe(25);
  });
  it('a paycheck of exactly the wage base or threshold', () => {
    expect(lastSocialSecurityPaycheck(f, 192300, 1)).toBeNull(); // never goes over
    expect(lastSocialSecurityPaycheck(f, 192300 / 2, 4)).toBe(2);
    expect(firstAdditionalMedicarePaycheck(f, 100000, 3)).toBe(3); // 2 × 100,000 = 200,000 exactly; the 3rd goes over
    expect(firstAdditionalMedicarePaycheck(f, 100000, 2)).toBeNull();
  });
});

describe('fitForPaycheck (Pub 15-T 2027 Worksheet 1A)', () => {
  it('$60,000 single biweekly: 51,400 → 1,280 + 12% × 30,600 = 4,952 ÷ 26 = 190.46', () => {
    const r = fitForPaycheck(fed, { gross: 60000 / 26, frequency: 'biweekly', filingStatus: 'single' });
    expect(r.withholding).toBe(190.46);
    expect(r.adjustedAnnualWage).toBe(51400);
  });
  it('$200 pre-tax 401(k) a paycheck: 46,200 → 1,280 + 12% × 25,400 = 4,328 ÷ 26 = 166.46', () => {
    const r = fitForPaycheck(fed, { gross: 60000 / 26, pretax: 200, frequency: 'biweekly', filingStatus: 'single' });
    expect(r.withholding).toBe(166.46);
  });
  it('$45,000 single biweekly: 36,400 → 1,280 + 12% × 15,600 = 3,152 ÷ 26 = 121.23', () => {
    expect(fitForPaycheck(fed, { gross: 45000 / 26, frequency: 'biweekly', filingStatus: 'single' }).withholding).toBe(121.23);
  });
  it('$95,000 MFJ semi-monthly: 82,100 → 2,560 + 12% × 36,200 = 6,904 ÷ 24 = 287.67', () => {
    expect(fitForPaycheck(fed, { gross: 95000 / 24, frequency: 'semimonthly', filingStatus: 'mfj' }).withholding).toBe(287.67);
  });
  it('nothing withheld up to $16,600 a year single (8,600 + 8,000) or $33,200 MFJ (12,900 + 20,300)', () => {
    expect(fitForPaycheck(fed, { gross: 16600 / 26, frequency: 'biweekly', filingStatus: 'single' }).withholding).toBe(0);
    expect(fitForPaycheck(fed, { gross: 33200 / 12, frequency: 'monthly', filingStatus: 'mfj' }).withholding).toBe(0);
  });
  it('Step 3 credits cannot make it negative; Step 4(c) is still added; pre-tax above gross gives 0 wages', () => {
    const r = fitForPaycheck(fed, { gross: 100, pretax: 500, frequency: 'weekly', filingStatus: 'single', step3: 4000, step4c: 10 });
    expect(r.fitWages).toBe(0);
    expect(r.withholding).toBe(10);
  });
});
