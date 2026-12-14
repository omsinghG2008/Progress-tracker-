// Dates are plain "YYYY-MM-DD" strings. Maths is done at noon UTC to avoid DST surprises.
import { ROLLOVER_HOUR } from './config.js';

const toDate = (day) => new Date(`${day}T12:00:00Z`);

export const addDays = (day, n) => new Date(toDate(day).getTime() + n * 864e5).toISOString().slice(0, 10);

export const weekday = (day) => toDate(day).getUTCDay();

// The "logical" day: anything before 02:00 still belongs to yesterday.
export function logicalDay(now = new Date()) {
  const calendar = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12))
    .toISOString().slice(0, 10);
  return now.getHours() < ROLLOVER_HOUR ? addDays(calendar, -1) : calendar;
}

export function secondsToRollover(now = new Date()) {
  const next = toDate(addDays(logicalDay(now), 1));
  const end = new Date(next.getUTCFullYear(), next.getUTCMonth(), next.getUTCDate(), ROLLOVER_HOUR);
  return Math.max(0, Math.floor((end - now) / 1000));
}

export const formatDay = (day) => toDate(day).toLocaleDateString(undefined, {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
