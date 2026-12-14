// Loading, saving and checking data.
import { STORAGE_KEY, OLD_THEMES, THEMES } from './config.js';
import { logicalDay } from './dates.js';

export const emptyState = () => ({ tasks: [], day: {}, off: [['0000-00-00', [1]]], theme: 'obsidian', start: logicalDay() });

// Rejects broken or hand-edited files before they can crash the app.
export function isValid(data) {
  return Boolean(
    data && Array.isArray(data.tasks) && data.day && Array.isArray(data.off) && data.off.length &&
    data.off.every((o) => Array.isArray(o) && Array.isArray(o[1])) &&
    data.tasks.every((t) => /^\w+$/.test(t.id) && /^\d{4}-\d\d-\d\d$/.test(t.d) &&
      typeof t.t === 'string' && [-1, 0, 1, 2, 3, 4].includes(t.r)) &&
    Object.values(data.day).every((r) => [1, 2, 3, 4].includes(r))
  );
}

// Sample tasks from older versions were saved with ids like "d12_0".
function removeDemoRecords(data) {
  const isDemo = (t) => /^d\d+_\d$/.test(t.id);
  const demoDays = data.tasks.filter(isDemo).map((t) => t.d);
  data.tasks = data.tasks.filter((t) => !isDemo(t));
  const realDays = new Set(data.tasks.map((t) => t.d));
  demoDays.filter((d) => !realDays.has(d)).forEach((d) => delete data.day[d]);
}

export function upgrade(data) {
  removeDemoRecords(data);
  if (!/^\d{4}-\d\d-\d\d$/.test(data.start)) data.start = logicalDay();
  data.theme = OLD_THEMES[data.theme] || data.theme;
  if (!THEMES[data.theme]) data.theme = 'obsidian';
  return data;
}

export function load() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return emptyState();
  try {
    const data = JSON.parse(raw);
    if (isValid(data)) return upgrade(data);
  } catch { /* handled below */ }
  // keep a copy so unreadable data is never silently overwritten
  localStorage.setItem(`${STORAGE_KEY}.backup`, raw);
  return emptyState();
}

export function save(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    alert('Could not save. Export your data from Settings.');
  }
}
