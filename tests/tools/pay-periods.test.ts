/** Pay calendar: hand-checked against a 2027 calendar (1 January 2027 is a Friday). */
import { describe, expect, it } from 'vitest';
import { payCalendar, weekdaysInYear, workHoursInYear, firstWeekday, daysInYear, datesOnWeekday } from '../../src/tools/pay-periods';

describe('biweekly', () => {
  it('starting Fri 1 Jan 2027 gives 27 paydays, three in January, July and December', () => {
    const c = payCalendar({ year: 2027, frequency: 'biweekly', anchor: '2027-01-01' });
    expect(c.count).toBe(27);
    expect(c.usualCount).toBe(26);
    expect(c.paydays[0]!.date).toBe('2027-01-01');
    expect(c.paydays.at(-1)!.date).toBe('2027-12-31');
    expect(c.extraMonths).toEqual([0, 6, 11]);
    expect(c.byMonth.reduce((a, n) => a + n, 0)).toBe(27);
  });

  it('starting Fri 8 Jan 2027 gives 26 paydays, three in April and October', () => {
    const c = payCalendar({ year: 2027, frequency: 'biweekly', anchor: '2027-01-08' });
    expect(c.count).toBe(26);
    expect(c.paydays.at(-1)!.date).toBe('2027-12-24');
    expect(c.extraMonths).toEqual([3, 9]);
  });

  it('an anchor in December 2026 lands on the same 2027 schedule', () => {
    const c = payCalendar({ year: 2027, frequency: 'biweekly', anchor: '2026-12-25' });
    expect(c.paydays[0]!.date).toBe('2027-01-08');
    expect(c.count).toBe(26);
  });
});

describe('weekly, semi-monthly and monthly', () => {
  it('weekly on Fridays in 2027 gives 53 paydays; on Mondays 52', () => {
    expect(payCalendar({ year: 2027, frequency: 'weekly', anchor: '2027-01-01' }).count).toBe(53);
    const mon = payCalendar({ year: 2027, frequency: 'weekly', anchor: '2027-01-04' });
    expect(mon.count).toBe(52);
    expect(mon.paydays[0]!.date).toBe('2027-01-04');
  });

  it('semi-monthly 15th and last day: Sat 15 May 2027 moves to Fri 14 May', () => {
    const c = payCalendar({ year: 2027, frequency: 'semimonthly', anchor: '', semimonthly: '15-last', weekendRule: 'before' });
    expect(c.count).toBe(24);
    const may = c.paydays.find((p) => p.scheduled === '2027-05-15')!;
    expect(may.date).toBe('2027-05-14');
    expect(may.moved).toBe(true);
    expect(c.extraMonths).toEqual([]);
  });

  it('weekend rule "after" moves Sat 15 May 2027 to Mon 17 May; "none" leaves it', () => {
    const after = payCalendar({ year: 2027, frequency: 'semimonthly', anchor: '', weekendRule: 'after' });
    expect(after.paydays.find((p) => p.scheduled === '2027-05-15')!.date).toBe('2027-05-17');
    const none = payCalendar({ year: 2027, frequency: 'semimonthly', anchor: '', weekendRule: 'none' });
    expect(none.paydays.every((p) => !p.moved)).toBe(true);
  });

  it('monthly on the last day: Sun 31 Jan 2027 is paid Fri 29 Jan', () => {
    const c = payCalendar({ year: 2027, frequency: 'monthly', anchor: '2027-01-31' });
    expect(c.count).toBe(12);
    expect(c.paydays[0]!.date).toBe('2027-01-29');
    expect(c.paydays[1]!.scheduled).toBe('2027-02-28');
  });

  it('a payday moved across New Year counts in the year the money arrives', () => {
    // Sat 1 Jan 2028 is paid Fri 31 Dec 2027: 25 semi-monthly paydays in 2027, 23 in 2028.
    const semi27 = payCalendar({ year: 2027, frequency: 'semimonthly', anchor: '', semimonthly: '1-15', weekendRule: 'before' });
    expect(semi27.count).toBe(25);
    expect(semi27.paydays.at(-1)).toMatchObject({ date: '2027-12-31', scheduled: '2028-01-01', moved: true, month: 11 });
    expect(semi27.byMonth[11]).toBe(3);
    const semi28 = payCalendar({ year: 2028, frequency: 'semimonthly', anchor: '', semimonthly: '1-15', weekendRule: 'before' });
    expect(semi28.count).toBe(23);
    expect(semi28.paydays[0]!.date).toBe('2028-01-14');
    // Monthly on the 1st: 13 paydays land in 2027.
    expect(payCalendar({ year: 2027, frequency: 'monthly', anchor: '2027-01-01' }).count).toBe(13);
    // "After": Sun 31 Dec 2028 is paid Mon 1 Jan 2029, so 2028 keeps 23 on the 15th/last schedule.
    const after28 = payCalendar({ year: 2028, frequency: 'semimonthly', anchor: '', weekendRule: 'after' });
    expect(after28.count).toBe(23);
    expect(after28.paydays.every((p) => p.date.startsWith('2028'))).toBe(true);
    // With "keep the date" nothing crosses: always 24.
    expect(payCalendar({ year: 2028, frequency: 'semimonthly', anchor: '', semimonthly: '1-15', weekendRule: 'none' }).count).toBe(24);
  });

  it('every listed payday is inside the year and byMonth adds up to the count', () => {
    for (const year of [2026, 2027, 2028, 2033])
      for (const semimonthly of ['15-last', '1-15'] as const)
        for (const weekendRule of ['before', 'after', 'none'] as const) {
          const c = payCalendar({ year, frequency: 'semimonthly', anchor: '', semimonthly, weekendRule });
          expect(c.paydays.every((p) => p.date.startsWith(String(year)))).toBe(true);
          expect(c.byMonth.reduce((a, n) => a + n, 0)).toBe(c.count);
        }
  });

  it('an invalid anchor gives an empty weekly calendar rather than bad dates', () => {
    expect(payCalendar({ year: 2027, frequency: 'weekly', anchor: '2027-02-30' }).count).toBe(0);
  });
});

describe('weekdays and work hours', () => {
  it('2027 has 261 weekdays and 2,088 eight-hour work hours', () => {
    expect(firstWeekday(2027)).toBe(5);
    expect(daysInYear(2027)).toBe(365);
    expect(weekdaysInYear(2027)).toBe(261);
    expect(workHoursInYear(2027)).toBe(2088);
  });

  it('2026 has 261 weekdays; leap year 2028 starting on a Saturday has 260', () => {
    expect(weekdaysInYear(2026)).toBe(261);
    expect(daysInYear(2028)).toBe(366);
    expect(weekdaysInYear(2028)).toBe(260);
  });

  it('there are 53 Fridays in 2027', () => {
    expect(datesOnWeekday(2027, 5)).toHaveLength(53);
  });
});
