/** Tip pool and tip-out splits. Hand-checked figures. */
import { describe, expect, it } from 'vitest';
import { allocateCents, splitTipPool, tipOut, TIP_POOL_RULES } from '../../src/tools/tip-pool';

const amounts = (r: ReturnType<typeof splitTipPool>) => r.shares.map((s) => s.amount);

describe('tip pool split', () => {
  it('by hours: $1,000 over 30, 20 and 50 hours → $300, $200, $500', () => {
    const r = splitTipPool(1000, [
      { name: 'A', hours: 30, points: 1 },
      { name: 'B', hours: 20, points: 1 },
      { name: 'C', hours: 50, points: 1 },
    ], 'hours');
    expect(amounts(r)).toEqual([300, 200, 500]);
    expect(r.poolPerHour).toBe(10);
  });
  it('leftover cents go to the largest remainders, so shares add up exactly', () => {
    const r = splitTipPool(100, [1, 2, 3].map((i) => ({ name: `P${i}`, hours: 1, points: 1 })), 'hours');
    expect(amounts(r)).toEqual([33.34, 33.33, 33.33]);
    expect(r.distributed).toBe(100);
    expect(allocateCents(1000, [1, 1, 1, 0])).toEqual([334, 333, 333, 0]);
  });
  it('by points: 10, 5, 5 points share $600 as $300, $150, $150', () => {
    const r = splitTipPool(600, [
      { name: 'Server', hours: 8, points: 10 },
      { name: 'Busser', hours: 8, points: 5 },
      { name: 'Runner', hours: 4, points: 5 },
    ], 'points');
    expect(amounts(r)).toEqual([300, 150, 150]);
  });
  it('hours × points: 8×10, 6×5, 4×5 share $260 as $160, $60, $40', () => {
    const r = splitTipPool(260, [
      { name: 'Server', hours: 8, points: 10 },
      { name: 'Busser', hours: 6, points: 5 },
      { name: 'Host', hours: 4, points: 5 },
    ], 'hoursPoints');
    expect(amounts(r)).toEqual([160, 60, 40]);
    expect(r.shares.map((s) => s.perHour)).toEqual([20, 10, 10]);
  });
  it('odd pools always add back to the pool total', () => {
    const r = splitTipPool(1234.57, [
      { name: 'A', hours: 7.33, points: 1 },
      { name: 'B', hours: 6.67, points: 1 },
      { name: 'C', hours: 0.01, points: 1 },
    ], 'hours');
    expect(r.distributed).toBe(1234.57);
    expect(Math.round(r.shares.reduce((a, s) => a + s.amount, 0) * 100)).toBe(123457);
    expect(splitTipPool(0.05, [1, 2, 3].map((i) => ({ name: `P${i}`, hours: 1, points: 1 })), 'hours').shares.map((s) => s.amount)).toEqual([0.02, 0.02, 0.01]);
  });
  it('no weights → nothing paid out, no NaN', () => {
    const r = splitTipPool(500, [{ name: 'A', hours: 0, points: 0 }], 'hoursPoints');
    expect(r).toMatchObject({ distributed: 0, totalWeight: 0, poolPerHour: 0 });
    expect(r.shares[0]!.share).toBe(0);
  });
  it('a member with no hours gets nothing', () => {
    const r = splitTipPool(90, [
      { name: 'A', hours: 6, points: 1 },
      { name: 'B', hours: 0, points: 1 },
      { name: 'C', hours: 3, points: 1 },
    ], 'hours');
    expect(amounts(r)).toEqual([60, 0, 30]);
  });
});

describe('tip-outs', () => {
  it('15% of $300 tips to the busser and 5% to the bar → keeps $240', () => {
    const r = tipOut({ tips: 300, basis: 'tips', lines: [{ role: 'Busser', percent: 0.15 }, { role: 'Bar', percent: 0.05 }] });
    expect(r.lines.map((l) => l.amount)).toEqual([45, 15]);
    expect(r.totalTipOut).toBe(60);
    expect(r.kept).toBe(240);
    expect(r.shareOfTips).toBeCloseTo(0.2, 10);
  });
  it('2% + 1% of $1,500 sales from $285 tips → $45 out, $240 kept', () => {
    const r = tipOut({ tips: 285, sales: 1500, basis: 'sales', lines: [{ role: 'Busser', percent: 0.02 }, { role: 'Runner', percent: 0.01 }] });
    expect(r.lines.map((l) => l.amount)).toEqual([30, 15]);
    expect(r.kept).toBe(240);
    expect(r.exceedsTips).toBe(false);
  });
});

describe('federal tip figures (DOL Fact Sheet #15)', () => {
  it('maximum tip credit = federal minimum wage − tipped cash wage', () => {
    const d = TIP_POOL_RULES.data;
    expect(Math.round((d.federal_minimum_wage - d.tipped_cash_wage_minimum) * 100) / 100).toBe(d.max_tip_credit);
  });
});
