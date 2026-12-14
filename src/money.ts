import type { PayFrequency, RateTable } from './types';

/**
 * Round half away from zero to cents. Rounds to whole millionths first, so an exact half-cent that
 * floating point stores a hair low (6.2% of $602.50 = 37.355) still rounds up. Exact below ~$9 billion.
 */
export function cents(n: number): number {
  const r = Math.round(Math.round(Math.abs(n) * 1e6) / 1e4) / 100;
  return n < 0 && r !== 0 ? -r : r;
}

export function clamp0(n: number): number {
  return n > 0 ? n : 0;
}

export const PERIODS_PER_YEAR: Record<PayFrequency, number> = {
  daily: 260,
  weekly: 52,
  biweekly: 26,
  semimonthly: 24,
  monthly: 12,
  quarterly: 4,
  semiannual: 2,
  annual: 1,
};

export const FREQUENCY_LABELS: Record<PayFrequency, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  biweekly: 'Every two weeks (biweekly)',
  semimonthly: 'Twice a month (semi-monthly)',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  semiannual: 'Twice a year',
  annual: 'Annually',
};

/**
 * Apply a rate table: find the last row whose `over` is <= amount, then
 * base + rate × (amount − over). Rows must be sorted ascending by `over`.
 */
export function applyRateTable(table: RateTable, amount: number): number {
  if (amount <= 0 || table.length === 0) return 0;
  let row = table[0]!;
  for (const r of table) {
    if (amount >= r.over) row = r;
    else break;
  }
  return clamp0(row.base + row.rate * (amount - row.over));
}

/** Marginal rate of a table at an amount. */
export function marginalRate(table: RateTable, amount: number): number {
  let rate = 0;
  for (const r of table) {
    if (amount >= r.over) rate = r.rate;
    else break;
  }
  return rate;
}

/**
 * Build a cumulative rate table from bracket starts and rates
 * (e.g. 10% from 0, 12% from 12,400 …). Used to cross-check published tables.
 */
export function tableFromBrackets(brackets: { over: number; rate: number }[], offset = 0): RateTable {
  const rows: RateTable = [];
  let base = 0;
  brackets.forEach((b, i) => {
    if (i > 0) {
      const prev = brackets[i - 1]!;
      base += prev.rate * (b.over - prev.over);
    }
    rows.push({ over: b.over + offset, base: cents(base), rate: b.rate });
  });
  return rows;
}
