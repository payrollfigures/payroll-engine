/** Time helpers: all internal arithmetic is in whole minutes to avoid float drift. */

/** Parse "HH:MM" (24-hour) into minutes after midnight. Returns null if invalid. */
export function parseHHMM(s: string | undefined | null): number | null {
  if (!s) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 24 || min > 59 || (h === 24 && min !== 0)) return null;
  return h * 60 + min;
}

/** Minutes → "H:MM" (duration, may exceed 24h). */
export function formatDuration(minutes: number): string {
  const sign = minutes < 0 ? '-' : '';
  const m = Math.abs(Math.round(minutes));
  return `${sign}${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

/** Minutes → decimal hours rounded to 2 places. */
export function toDecimalHours(minutes: number): number {
  return Math.round((minutes / 60) * 100) / 100;
}

/** Hours + minutes → decimal hours (unrounded). */
export function hoursMinutesToDecimal(hours: number, minutes: number): number {
  return hours + minutes / 60;
}

/** Decimal hours → { hours, minutes } with minutes rounded to the nearest whole minute. */
export function decimalToHoursMinutes(decimal: number): { hours: number; minutes: number } {
  const total = Math.round(decimal * 60);
  return { hours: Math.floor(total / 60), minutes: total % 60 };
}

/** Minutes after midnight → 24-hour "HHMM" military time. */
export function toMilitary(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}`;
}

/** Minutes after midnight → "h:mm AM/PM". */
export function toTwelveHour(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const suffix = h24 < 12 ? 'AM' : 'PM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m % 60).padStart(2, '0')} ${suffix}`;
}

/**
 * Parse military time: "0730", "730", "07:30", "1945", "2400".
 * Returns minutes after midnight or null.
 */
export function parseMilitary(s: string): number | null {
  const t = s.trim().replace(':', '');
  if (!/^\d{3,4}$/.test(t)) return null;
  const padded = t.padStart(4, '0');
  const h = Number(padded.slice(0, 2));
  const min = Number(padded.slice(2));
  if (h > 24 || min > 59 || (h === 24 && min !== 0)) return null;
  return h * 60 + min;
}

/** Parse "7:30 PM", "7 pm", "12:05am". Returns minutes after midnight or null. */
export function parseTwelveHour(s: string): number | null {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m?\.?\s*$/i.exec(s);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (h < 1 || h > 12 || min > 59) return null;
  const pm = m[3]!.toLowerCase() === 'p';
  if (h === 12) h = 0;
  return (pm ? h + 12 : h) * 60 + min;
}
