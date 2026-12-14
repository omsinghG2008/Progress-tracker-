// The rules of the ledger: locks, off days, scores and streaks. No screen code here.
import { RATINGS } from './config.js';
import { addDays, weekday } from './dates.js';

// Only today and yesterday can be changed.
export const isEditable = (day, today) => day === today || day === addDays(today, -1);

// The first day with anything recorded, or the day the app was first opened.
export function startDay(state, today) {
  return [state.start || today, ...state.tasks.map((t) => t.d), ...Object.keys(state.day)].sort()[0];
}

// Off-day settings keep history: [[fromDate, [weekdays]], ...]
export function offDaysOn(state, day) {
  return state.off.filter(([from]) => from <= day).pop()?.[1] ?? [];
}

export function summarize(state, day, today) {
  const tasks = state.tasks.filter((t) => t.d === day);
  const locked = day < addDays(today, -1);
  const off = offDaysOn(state, day).includes(weekday(day));
  const dayRating = state.day[day];

  // Once anything is rated (or the day locks) every task counts, so scores don't jump later.
  // On off days only rated work counts, as a bonus.
  const started = locked || tasks.some((t) => t.r);
  const counted = off ? tasks.filter((t) => t.r) : started ? tasks : [];
  const average = counted.length
    ? counted.reduce((sum, t) => sum + (RATINGS[t.r]?.score ?? 0), 0) / counted.length
    : null;

  let score = average;
  if (dayRating) {
    const rated = RATINGS[dayRating].score;
    score = average === null ? rated : (average + rated) / 2;
  }

  const done = tasks.reduce((sum, t) => sum + (t.r > 1 ? 1 : t.r === 1 ? 0.5 : 0), 0);
  const discipline = tasks.length ? (100 * done) / tasks.length : null;

  let level = 0;
  if (score !== null) level = score >= 93 ? 4 : score >= 78 ? 3 : score >= 60 ? 2 : score >= 25 ? 1 : -1;

  return { day, tasks, locked, off, score, discipline, level, active: !off && score !== null };
}

// Consecutive days scoring 50+. Off days are skipped; open days don't break it yet.
export function streak(state, today) {
  const first = [...state.tasks.map((t) => t.d), ...Object.keys(state.day)].sort()[0];
  let count = 0;
  for (let day = today; first && day >= first; day = addDays(day, -1)) {
    const info = summarize(state, day, today);
    if (info.off) continue;
    if (info.score >= 50) count++;
    else if (!isEditable(day, today)) break;
  }
  return count;
}
