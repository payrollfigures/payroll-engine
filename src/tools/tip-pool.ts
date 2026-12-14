/**
 * Tip pool and tip-out calculator (/tip-pool-calculator).
 *
 * - Split a pool by hours worked, by points (role weights), or by hours × points.
 *   Shares are worked out in whole cents and the leftover cents go to the largest remainders,
 *   so the shares always add up to the pool exactly.
 * - Tip-outs: percentages of a server's tips (or of sales) paid to support staff.
 * - Federal tip-pool rules (DOL Fact Sheet #15, 29 CFR 531.54) are in data/rules/tip-pool.json.
 */
import tipPoolData from '../../data/rules/tip-pool.json';
import { cents } from '../money';
import type { DataFile } from '../types';

export interface TipPoolRules {
  federal_minimum_wage: number;
  tipped_cash_wage_minimum: number;
  max_tip_credit: number;
  tipped_employee_monthly_tips_over: number;
}

export const TIP_POOL_RULES = tipPoolData as DataFile<TipPoolRules>;

export type SplitMethod = 'hours' | 'points' | 'hoursPoints';

export interface PoolMember {
  name: string;
  role?: string;
  hours: number;
  points: number;
}

export interface PoolShare extends PoolMember {
  weight: number;
  /** Share of the pool, 0–1. */
  share: number;
  amount: number;
  /** Tips per hour worked (0 if no hours). */
  perHour: number;
}

export interface PoolResult {
  shares: PoolShare[];
  totalWeight: number;
  totalHours: number;
  distributed: number;
  /** Pool ÷ all hours: the average tip rate per hour. */
  poolPerHour: number;
}

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function memberWeight(m: PoolMember, method: SplitMethod): number {
  const h = pos(m.hours);
  const p = pos(m.points);
  if (method === 'hours') return h;
  if (method === 'points') return p;
  return h * p;
}

/**
 * Split integer cents in proportion to weights (largest-remainder method).
 * Ties go to the earlier row, so the result is stable.
 */
export function allocateCents(totalCents: number, weights: number[]): number[] {
  const sum = weights.reduce((a, w) => a + pos(w), 0);
  if (totalCents <= 0 || sum <= 0) return weights.map(() => 0);
  const exact = weights.map((w) => (pos(w) / sum) * totalCents);
  const floors = exact.map((x) => Math.floor(x + 1e-9));
  let left = totalCents - floors.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, i) => ({ i, r: x - Math.floor(x + 1e-9) }))
    .filter((o) => pos(weights[o.i]!) > 0)
    .sort((a, b) => b.r - a.r || a.i - b.i);
  for (let k = 0; left > 0 && order.length > 0; k = (k + 1) % order.length, left--) floors[order[k]!.i]! += 1;
  return floors;
}

export function splitTipPool(pool: number, members: PoolMember[], method: SplitMethod): PoolResult {
  const totalCents = Math.round(pos(pool) * 100);
  const weights = members.map((m) => memberWeight(m, method));
  const alloc = allocateCents(totalCents, weights);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const totalHours = members.reduce((a, m) => a + pos(m.hours), 0);
  const shares = members.map((m, i) => {
    const amount = alloc[i]! / 100;
    const h = pos(m.hours);
    return {
      ...m,
      weight: weights[i]!,
      share: totalWeight > 0 ? weights[i]! / totalWeight : 0,
      amount,
      perHour: h > 0 ? cents(amount / h) : 0,
    };
  });
  return {
    shares,
    totalWeight,
    totalHours,
    distributed: alloc.reduce((a, b) => a + b, 0) / 100,
    poolPerHour: totalHours > 0 ? cents(pos(pool) / totalHours) : 0,
  };
}

export type TipOutBasis = 'tips' | 'sales';

export interface TipOutInput {
  /** Tips the server received. */
  tips: number;
  /** Sales for the shift; needed when the tip-out is a percentage of sales. */
  sales?: number;
  basis: TipOutBasis;
  lines: { role: string; percent: number }[];
}

export interface TipOutResult {
  lines: { role: string; percent: number; amount: number }[];
  totalTipOut: number;
  kept: number;
  /** Tip-out as a share of the server's tips. */
  shareOfTips: number;
  /** True when the tip-outs add up to more than the tips received. */
  exceedsTips: boolean;
}

export function tipOut(input: TipOutInput): TipOutResult {
  const tips = pos(input.tips);
  const basisAmount = input.basis === 'sales' ? pos(input.sales ?? 0) : tips;
  const lines = input.lines.map((l) => ({ role: l.role, percent: pos(l.percent), amount: cents(basisAmount * pos(l.percent)) }));
  const totalTipOut = cents(lines.reduce((a, l) => a + l.amount, 0));
  return {
    lines,
    totalTipOut,
    kept: cents(tips - totalTipOut),
    shareOfTips: tips > 0 ? totalTipOut / tips : 0,
    exceedsTips: totalTipOut > tips,
  };
}
