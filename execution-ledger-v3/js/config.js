// Settings you are most likely to change live here.

export const STORAGE_KEY = 'execLedger1'; // same key as v1, so old data carries over
export const ROLLOVER_HOUR = 2;           // a new day starts at 02:00

export const RATINGS = {
  1:    { name: 'Half',       score: 50,  color: '--r1' },
  2:    { name: 'Completed',  score: 70,  color: '--r2' },
  3:    { name: 'Productive', score: 85,  color: '--r3' },
  4:    { name: 'Great',      score: 100, color: '--r4' },
  '-1': { name: 'Missed',     score: 0,   color: '--miss' },
};

export const THEMES = {
  obsidian: 'Obsidian desk (dark)',
  blueprint: 'Blueprint (dark)',
  ember: 'Ember forge (dark)',
  nebula: 'Nebula (dark)',
  paper: 'Ledger paper (light)',
  daylight: 'Daylight (light)',
};

// theme names used by v1
export const OLD_THEMES = { frost: 'daylight', amber: 'ember', violet: 'nebula' };

export const RANGES = { 7: '7D', 15: '15D', 30: '30D', 50: '50D', 100: '100D', 365: '1Y' };
