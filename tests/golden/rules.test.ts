/** Guide rule data: the DOL Fact Sheet #56C worked example must reproduce from the stored rules. */
import { describe, expect, it } from 'vitest';
import { FLSA_OVERTIME, FULL_TIME_RULES } from '../../src';

const r2 = (n: number) => Math.round(n * 100) / 100;

describe('FLSA regular rate (DOL Fact Sheet #56C, Example A)', () => {
  it('$10/hr, $50 bonus, 43 hours → $11.16 regular rate, $16.74 overtime due, $496.74 total', () => {
    const d = FLSA_OVERTIME.data;
    const ex = d.dol_example_a;
    const total = ex.rate * ex.hours + ex.bonus;
    const rr = r2(total / ex.hours);
    const due = r2(r2(rr * (d.overtime_multiplier - 1)) * (ex.hours - d.weekly_threshold_hours));
    expect(rr).toBe(ex.regular_rate);
    expect(due).toBe(ex.overtime_due);
    expect(r2(total + due)).toBe(ex.total);
  });
});

describe('Full-time definitions', () => {
  it('ACA 30 h/week ≈ 130 h/month; BLS 35 h', () => {
    expect(FULL_TIME_RULES.data.aca_weekly_hours).toBe(30);
    expect(FULL_TIME_RULES.data.aca_monthly_hours).toBe(130);
    expect(FULL_TIME_RULES.data.bls_full_time_weekly_hours).toBe(35);
  });
});
