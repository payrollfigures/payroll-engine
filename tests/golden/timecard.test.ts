/**
 * Golden tests: time card engine. Cases are worked by hand from the rules cited in
 * data/overtime-rules/*.json (FLSA §7, CA Labor Code §510 / DLSE FAQ, AK, CO).
 * Reviewer sign-off: Shannon Rigali, CPA, 13 Dec 2026.
 */
import { describe, expect, it } from 'vitest';
import { calculateTimecard, type DayInput } from '../../src/timecard/timecard';
import { decimalToHoursMinutes, hoursMinutesToDecimal, parseMilitary, parseTwelveHour, toMilitary, toTwelveHour } from '../../src/timecard/time';

const lunch = [{ minutes: 30, paid: false }];
const day = (inT: string, out: string, breaks = lunch): DayInput => ({ in: inT, out, breaks });
const off: DayInput = {};
const h = (m: number) => m / 60;

describe('time card – federal weekly overtime', () => {
  it('9–5 with a 30-minute unpaid lunch, Mon–Fri = 37.5 h, no overtime', () => {
    const r = calculateTimecard({ days: [...Array(5).fill(day('09:00', '17:00')), off, off], rate: 20 });
    expect(h(r.totalMinutes)).toBe(37.5);
    expect(r.overtimeMinutes).toBe(0);
    expect(r.pay?.gross).toBe(750);
  });

  it('5 × 9-hour days (7:00–16:30, 30 min lunch) = 45 h → 5 h at 1.5×', () => {
    const r = calculateTimecard({ days: [...Array(5).fill(day('07:00', '16:30')), off, off], rate: 18 });
    expect(h(r.totalMinutes)).toBe(45);
    expect(h(r.regularMinutes)).toBe(40);
    expect(h(r.overtimeMinutes)).toBe(5);
    expect(r.pay?.gross).toBe(40 * 18 + 5 * 27); // 855
    expect(r.pay?.overtimePremium).toBe(45);
    expect(r.pay?.flsaPremium).toBe(45);
  });

  it('biweekly sheet calculates overtime per workweek, not over 80 hours', () => {
    const week1 = Array(5).fill(day('08:00', '18:30')); // 10 h × 5 = 50 h
    const week2 = Array(5).fill(day('09:00', '15:30')); // 6 h × 5 = 30 h
    const r = calculateTimecard({ days: [...week1, off, off, ...week2, off, off], rate: 10 });
    expect(h(r.totalMinutes)).toBe(80);
    expect(h(r.overtimeMinutes)).toBe(10); // 10 h over 40 in week 1, even though the total is 80
    expect(r.weeks).toHaveLength(2);
  });

  it('overnight shift 22:00–06:30 with paid 15-minute break = 8.5 h', () => {
    const r = calculateTimecard({ days: [day('22:00', '06:30', [{ minutes: 15, paid: true }])] });
    expect(r.days[0]!.overnight).toBe(true);
    expect(h(r.totalMinutes)).toBe(8.5);
  });

  it('warns when a break under 20 minutes is unpaid', () => {
    const r = calculateTimecard({ days: [day('09:00', '17:00', [{ minutes: 15, paid: false }])] });
    expect(r.warnings.join(' ')).toMatch(/785\.18/);
  });

  it('rounds punches to the nearest quarter hour', () => {
    // 8:07 → 8:00, 16:53 → 17:00; 9 h span − 0.5 h lunch = 8.5 h
    const r = calculateTimecard({ days: [day('08:07', '16:53')], rounding: 15 });
    expect(h(r.totalMinutes)).toBe(8.5);
    // 8:08 → 8:15
    const r2 = calculateTimecard({ days: [day('08:08', '16:53')], rounding: 15 });
    expect(h(r2.totalMinutes)).toBe(8.25);
  });

  it('carry-in hours from earlier in the workweek count toward 40', () => {
    const r = calculateTimecard({ days: [day('09:00', '17:30'), day('09:00', '17:30')], carryInHours: 32 });
    expect(h(r.totalMinutes)).toBe(16);
    expect(h(r.overtimeMinutes)).toBe(8);
    expect(h(r.flsaOvertimeMinutes)).toBe(8);
  });
});

describe('time card – California', () => {
  it('a 13-hour day: 8 regular, 4 at 1.5×, 1 at 2×', () => {
    const r = calculateTimecard({ days: [day('06:00', '19:30')], rule: 'CA', rate: 20 });
    expect(h(r.regularMinutes)).toBe(8);
    expect(h(r.overtimeMinutes)).toBe(4);
    expect(h(r.doubleTimeMinutes)).toBe(1);
    expect(r.pay?.gross).toBe(160 + 120 + 40);
    // FLSA premium is zero: the week is only 13 hours.
    expect(r.pay?.flsaPremium).toBe(0);
    expect(r.pay?.overtimePremium).toBe(4 * 10 + 1 * 20);
  });

  it('4 × 10-hour days = 32 regular + 8 daily OT, no weekly OT', () => {
    const r = calculateTimecard({ days: [...Array(4).fill(day('07:00', '17:30')), off, off, off], rule: 'CA' });
    expect(h(r.totalMinutes)).toBe(40);
    expect(h(r.regularMinutes)).toBe(32);
    expect(h(r.overtimeMinutes)).toBe(8);
  });

  it('six 8-hour days: weekly overtime on day 6, no pyramiding', () => {
    const r = calculateTimecard({ days: [...Array(6).fill(day('08:00', '16:30')), off], rule: 'CA' });
    expect(h(r.regularMinutes)).toBe(40);
    expect(h(r.overtimeMinutes)).toBe(8);
  });

  it('7th consecutive day: first 8 h at 1.5×, beyond 8 at 2×', () => {
    const days = [...Array(6).fill(day('09:00', '13:00', [])), day('08:00', '18:00', [])];
    const r = calculateTimecard({ days, rule: 'CA' });
    // Days 1–6: 4 h each = 24 regular. Day 7: 10 h → 8 at 1.5×, 2 at 2×.
    expect(h(r.regularMinutes)).toBe(24);
    expect(h(r.overtimeMinutes)).toBe(8);
    expect(h(r.doubleTimeMinutes)).toBe(2);
  });
});

describe('time card – other daily-overtime states', () => {
  it('Alaska: daily OT over 8 only for employers with 4+ staff', () => {
    const d = [day('07:00', '17:30')]; // 10 h
    expect(h(calculateTimecard({ days: d, rule: 'AK' }).overtimeMinutes)).toBe(2);
    expect(h(calculateTimecard({ days: d, rule: 'AK', akEmployerHas4Plus: false }).overtimeMinutes)).toBe(0);
  });

  it('Colorado: daily OT over 12', () => {
    const r = calculateTimecard({ days: [day('06:00', '19:30')], rule: 'CO' }); // 13 h
    expect(h(r.overtimeMinutes)).toBe(1);
  });

  it('Nevada: daily OT only when the user says the rate is below the threshold', () => {
    const d = [day('07:00', '17:30')];
    expect(h(calculateTimecard({ days: d, rule: 'NV' }).overtimeMinutes)).toBe(0);
    expect(h(calculateTimecard({ days: d, rule: 'NV', nvRateBelowThreshold: true }).overtimeMinutes)).toBe(2);
  });
});

describe('conversions', () => {
  it('hours and minutes to decimal', () => {
    expect(hoursMinutesToDecimal(7, 45)).toBe(7.75);
    expect(decimalToHoursMinutes(7.75)).toEqual({ hours: 7, minutes: 45 });
    expect(decimalToHoursMinutes(8.1)).toEqual({ hours: 8, minutes: 6 });
  });
  it('military time', () => {
    expect(parseMilitary('1945')).toBe(19 * 60 + 45);
    expect(parseMilitary('0730')).toBe(450);
    expect(parseMilitary('2400')).toBe(1440);
    expect(parseMilitary('2460')).toBeNull();
    expect(toMilitary(19 * 60 + 45)).toBe('1945');
    expect(toTwelveHour(0)).toBe('12:00 AM');
    expect(toTwelveHour(12 * 60 + 5)).toBe('12:05 PM');
    expect(parseTwelveHour('7:30 pm')).toBe(19 * 60 + 30);
    expect(parseTwelveHour('12 am')).toBe(0);
  });
});
