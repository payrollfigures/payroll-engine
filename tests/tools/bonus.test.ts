/**
 * Bonus withholding. Hand-checked: 2027 federal flat rate 22% (37% over $1M of supplemental pay),
 * Social Security 6.2% to the $192,300 wage base, Medicare 1.45%, Additional Medicare 0.9% over $200,000.
 */
import { describe, expect, it } from 'vitest';
import { bonusTax, grossUpBonus, type BonusInput } from '../../src/tools/bonus';
import { MI_DATA, IL_DATA } from '../../src';

const base: BonusInput = { year: 2027, bonus: 5000, regularPay: 2500, frequency: 'biweekly', filingStatus: 'single', state: null };

describe('bonusTax', () => {
  it('$5,000 bonus, flat method: $1,100 federal, $310 Social Security, $72.50 Medicare', () => {
    const r = bonusTax(base);
    expect(r.flat.federal).toBe(1100);
    expect(r.flat.socialSecurity).toBe(310);
    expect(r.flat.medicare).toBe(72.5);
    expect(r.flat.additionalMedicare).toBe(0);
    expect(r.flat.net).toBe(3517.5);
    expect(r.flat.stateMethod).toBe('none');
  });

  it('aggregate method: $7,500 × 26 − $8,600 = $186,400 → $1,352.88 on the check, less $213.54 regular', () => {
    const r = bonusTax(base);
    expect(r.regular.federal).toBe(213.54);
    expect(r.aggregate.federal).toBe(1139.34);
    expect(r.aggregate.net).toBe(3478.16);
  });

  it('37% applies to supplemental pay over $1 million for the year', () => {
    const big = bonusTax({ ...base, bonus: 1_200_000, regularPay: 0 });
    expect(big.flat.federal).toBe(294000);
    expect(big.flat.socialSecurity).toBe(11922.6);
    expect(big.flat.medicare).toBe(17400);
    expect(big.flat.additionalMedicare).toBe(9000);
    const later = bonusTax({ ...base, bonus: 1_200_000, regularPay: 0, ytdSupplemental: 500_000 });
    expect(later.flat.federal).toBe(369000);
  });

  it('Social Security stops at the wage base using wages paid earlier in the year', () => {
    const r = bonusTax({ ...base, bonus: 10000, regularPay: 0, ytdWages: 190000 });
    expect(r.flat.socialSecurity).toBe(142.6);
    expect(r.flat.medicare).toBe(145);
    expect(r.flat.additionalMedicare).toBe(0);
  });

  it('earlier bonuses count toward the wage base even if earlier wages are left blank', () => {
    // $300,000 of bonuses already paid: Social Security is used up and Additional Medicare applies.
    // Before the fix the bonus was charged $310 Social Security and no Additional Medicare.
    const r = bonusTax({ ...base, ytdSupplemental: 300000 });
    expect(r.flat.socialSecurity).toBe(0);
    expect(r.flat.additionalMedicare).toBe(45);
    // When both are given, the larger one is used (wages already include the bonuses).
    const both = bonusTax({ ...base, regularPay: 0, ytdWages: 190000, ytdSupplemental: 20000 });
    expect(both.flat.socialSecurity).toBe(142.6);
  });

  it('a bonus that crosses $1 million: the part over it is withheld at 37% under both methods', () => {
    // $900,000 of bonuses earlier, $200,000 now: $100,000 at 22% + $100,000 at 37% = $59,000.
    const r = bonusTax({ ...base, bonus: 200000, regularPay: 0, ytdWages: 950000, ytdSupplemental: 900000 });
    expect(r.flat.federal).toBe(59000);
    // Aggregate: $100,000 × 26 = $2,600,000 − $8,600 on the single table, then 37% on the other $100,000.
    // 199,237.75 + 37% × (2,591,400 − 669,375) = 910,387 ÷ 26 = 35,014.88; + 37,000 = 72,014.88
    expect(r.aggregate.federal).toBe(72014.88);
    expect(r.flat.additionalMedicare).toBe(1800);
  });

  it('Michigan withholds the bonus at its flat supplemental rate', () => {
    const rate = MI_DATA[2027].data.supplemental_rate;
    const r = bonusTax({ ...base, state: 'MI' });
    expect(r.stateFlatRate).toBe(rate);
    expect(r.flat.stateMethod).toBe('flat');
    expect(r.flat.stateIncome).toBe(Math.round(5000 * rate * 100) / 100);
  });

  it('Illinois has no separate bonus rate here: the bonus is withheld at the flat income-tax rate', () => {
    const r = bonusTax({ ...base, state: 'IL' });
    expect(r.stateFlatRate).toBeNull();
    expect(r.flat.stateMethod).toBe('regular');
    expect(r.flat.stateIncome).toBeCloseTo(5000 * IL_DATA[2027].data.rate, 1);
  });
});

describe('grossUpBonus', () => {
  it('to net $1,000 under the flat method you need $1,421.46 (22% + 7.65%)', () => {
    const { bonus: _b, ...rest } = base;
    const g = grossUpBonus(rest, 1000, 'flat');
    expect(g.gross).toBe(1421.46);
    expect(g.net).toBe(1000);
    expect(bonusTax({ ...base, bonus: 1421.45 }).flat.net).toBeLessThan(1000);
  });

  it('gross-up past the Social Security wage base needs less gross than the naive formula', () => {
    const { bonus: _b, ...rest } = base;
    const g = grossUpBonus({ ...rest, regularPay: 0, ytdWages: 192300 }, 10000, 'flat');
    // No Social Security left. 22% + 1.45%, plus 0.9% Additional Medicare on wages over $200,000
    // (the first $7,700 of the bonus is below it): G = (10,000 − 0.009 × 7,700) ÷ 0.7565 = 13,127.16
    expect(g.gross).toBeCloseTo(13127.16, 1);
    expect(g.result.socialSecurity).toBe(0);
    expect(g.net).toBeGreaterThanOrEqual(10000);
  });
});
