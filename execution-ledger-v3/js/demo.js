// Sample data. Each scenario returns a rating (0-4) for a day that is "age" days old.
import { addDays, weekday } from './dates.js';
import { emptyState } from './store.js';

const noise = (age, j) => (age * 37 + j * 53) % 11;
const clamp = (n) => Math.max(0, Math.min(4, Math.round(n)));

export const SCENARIOS = {
  mixed:    { name: 'Normal mix',   rate: (age, j) => noise(age, j) % 5 },
  climber:  { name: 'Steady climb', rate: (age, j) => clamp(4 - age / 14 + (noise(age, j) % 3) - 1) },
  burnout:  { name: 'Burnout',      rate: (age, j) => clamp(age / 8 + (noise(age, j) % 3) - 1) },
  comeback: { name: 'Comeback',     rate: (age, j) => (age > 20 ? noise(age, j) % 2 : age > 9 ? 0 : 2 + (noise(age, j) % 3)) },
  perfect:  { name: 'Perfect run',  rate: () => 4 },
  weekend:  { name: 'Weekend slump', rate: (age, j, day) => ([0, 6].includes(weekday(day)) ? noise(age, j) % 2 : 3) },
};

export function makeDemo(key, today) {
  const state = emptyState();
  const names = [['Pre-market plan', 'Trading'], ['Study for 2 hours', 'Study'], ['Journal trades', 'Review']];
  for (let age = 370; age >= 0; age--) {
    const day = addDays(today, -age);
    if (weekday(day) === 1) continue;
    names.forEach(([t, c], j) => {
      const r = SCENARIOS[key].rate(age, j, day);
      state.tasks.push({ id: `d${age}_${j}`, d: day, t, c, n: '', r: age === 0 && j ? 0 : r });
    });
  }
  return state;
}
