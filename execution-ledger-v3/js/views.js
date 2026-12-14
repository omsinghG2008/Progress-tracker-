// Builds the HTML for each screen. Nothing here changes data.
import { RATINGS, THEMES, RANGES } from './config.js';
import { addDays, formatDay } from './dates.js';
import { isEditable, summarize, streak, startDay } from './rules.js';
import { cornerHidden, installed } from './install.js';
import { heatmapHTML } from './charts.js';
import { SCENARIOS } from './demo.js';

const escapeHTML = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function ratingButtons(current, action, enabled, keys) {
  const buttons = keys.map((key) => `
    <button data-a="${action}" data-v="${key}" ${key === -1 || key > 2 ? 'data-strong' : ''}
      style="--c:var(${RATINGS[key].color})" aria-pressed="${current === key}" ${enabled ? '' : 'disabled'}>
      ${RATINGS[key].name}
    </button>`);
  return `<div class="pills">${buttons.join('')}</div>`;
}

function taskHTML(task, info, editable) {
  const rating = info.locked && !info.off && !task.r ? -1 : task.r;
  const stripe = rating ? `--c:var(${RATINGS[rating].color})` : '';
  return `
    <article class="task" data-id="${task.id}" style="${stripe}">
      <b>${escapeHTML(task.t)}</b> <span class="mut">${escapeHTML(task.c || '')}</span>
      ${task.n ? `<p class="mut">${escapeHTML(task.n)}</p>` : ''}
      ${ratingButtons(rating, 'rate', editable, [1, 2, 3, 4, -1])}
      ${editable ? '<div class="row"><button data-a="edit">Edit</button><button data-a="delete">Delete</button></div>' : ''}
    </article>`;
}

export function todayView({ state, today, selected }) {
  const info = summarize(state, selected, today);
  const editable = isEditable(selected, today);
  const off = editable ? '' : 'disabled';
  let status = selected === today ? 'Today is open.' : 'Yesterday is open until 02:00.';
  if (!editable) status = selected > today ? 'Future days are locked.' : 'This day is permanently locked.';

  return `
    <header class="hero">
      <div><h1>${formatDay(selected)}</h1><p class="mut">${status} ${info.off ? 'Off Day.' : ''}</p></div>
      <div class="scene"><div class="dial" title="Time left before 02:00"><i></i><i></i><i></i><b id="count"></b></div></div>
    </header>
    <div class="card row">
      <button data-a="move" data-v="-1" aria-label="Previous day">‹</button>
      <input type="date" id="date" value="${selected}" style="flex:1;width:auto;min-width:0">
      <button data-a="move" data-v="1" aria-label="Next day">›</button>
    </div>
    <div class="two">
      <section class="card">
        <h2>Tasks</h2>
        ${info.tasks.map((t) => taskHTML(t, info, editable)).join('') || '<p class="mut">No tasks for this day.</p>'}
      </section>
      <div>
        <section class="card"><h2>Whole-day rating</h2>${ratingButtons(state.day[selected], 'day', editable, [1, 2, 3, 4])}</section>
        <form class="card" id="addForm">
          <h2>Add task</h2>
          <input name="t" placeholder="What will you do?" aria-label="Title" required maxlength="120" ${off}>
          <input name="c" placeholder="Category" aria-label="Category" maxlength="30" ${off}>
          <textarea name="n" placeholder="Notes" aria-label="Notes" maxlength="500" ${off}></textarea>
          <button ${off}>Add task</button>
        </form>
      </div>
    </div>`;
}

// Never reaches back further than the day you started.
export function daysInRange(state, today, range) {
  const start = startDay(state, today);
  return Array.from({ length: range }, (_, i) => addDays(today, i - range + 1))
    .filter((day) => day >= start)
    .map((day) => summarize(state, day, today));
}

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const taskNames = (state) =>
  [...new Map(state.tasks.map((t) => [t.t.trim().toLowerCase(), t.t.trim()])).values()];

// Points for the chart: the whole day, or one task followed by its title.
export function chartPoints(days, series) {
  if (!series) {
    return days.filter((d) => d.active)
      .map((d) => ({ day: d.day, value: d.score, label: RATINGS[d.level].name }));
  }
  return days.flatMap((d) => {
    const matches = d.tasks.filter((t) => sameName(t.t, series));
    const counted = matches.filter((t) => t.r || (d.locked && !d.off));
    if (!counted.length) return [];
    const value = counted.reduce((sum, t) => sum + (RATINGS[t.r]?.score ?? 0), 0) / counted.length;
    const rating = counted[0].r;
    return [{ day: d.day, value, label: RATINGS[rating || -1].name }];
  });
}

// Used by both the real Stats tab and the Demo tab.
export function analyticsView({ state, today, range, series }, title) {
  const days = daysInRange(state, today, range);
  const active = days.filter((d) => d.active);
  const mean = (key) => {
    const values = active.map((d) => d[key]).filter((v) => v !== null);
    return values.length ? Math.round(values.reduce((a, b) => a + b) / values.length) : '–';
  };
  const stats = [['Average score', mean('score')], ['Tasks done %', mean('discipline')], ['Day streak', streak(state, today)]];
  const options = taskNames(state).map((name) =>
    `<option value="${escapeHTML(name)}" ${name === series ? 'selected' : ''}>${escapeHTML(name)}</option>`);

  return `
    <h1>${title}</h1>
    <p class="mut">Tracking since ${formatDay(startDay(state, today))}</p>
    <div class="tabs">${Object.entries(RANGES).map(([value, label]) =>
      `<button data-a="range" data-v="${value}" aria-pressed="${range === Number(value)}">${label}</button>`).join('')}</div>
    <div class="stats">${stats.map(([label, value]) => `<div class="card tilt"><span class="mut">${label}</span><b>${value}</b></div>`).join('')}</div>
    <section class="card">
      <h2>Progress heatmap</h2>
      ${heatmapHTML(days, range)}
      <p class="mut" id="cellInfo">Tap a day to see its details.</p>
      <p class="row mut">${[1, 2, 3, 4, -1].map((r) => `<span class="key" style="--c:var(${RATINGS[r].color})">${RATINGS[r].name}</span>`).join('')}<span class="key" style="--c:var(--off)">Off Day</span></p>
    </section>
    <section class="card">
      <h2>Performance chart</h2>
      <select id="series" aria-label="Choose what to chart"><option value="">All tasks (day score)</option>${options.join('')}</select>
      <b class="big"></b>
      <p class="mut note"></p>
      <div id="chart"></div>
    </section>`;
}

export function demoView(app) {
  const chips = Object.entries(SCENARIOS).map(([key, s]) =>
    `<button data-a="scenario" data-v="${key}" aria-pressed="${app.scenario === key}">${s.name}</button>`);
  return `<div class="card"><p>Preview only. Your own records are not touched.</p><div class="row">${chips.join('')}</div></div>`;
}

const SWATCHES = {
  obsidian: ['#0b0f14', '#2fd39a'], blueprint: ['#0a2342', '#6fe3ff'], ember: ['#1a0f0a', '#ff8a3d'],
  nebula: ['#0e0a24', '#c08bff'], paper: ['#f7f6f0', '#a3293d'], daylight: ['#e9f1fb', '#1f5fe0'],
};

export function settingsView({ state }) {
  const offDays = state.off[state.off.length - 1][1];
  const row = (action, title, text, extra = '') =>
    `<button class="setting ${extra}" data-a="${action}"><span><b>${title}</b><small>${text}</small></span><i>›</i></button>`;

  return `
    <h1>Settings</h1>
    <section class="card">
      <h2>Appearance</h2>
      <div class="themes">${Object.entries(THEMES).map(([key, name]) => `
        <button data-a="theme" data-v="${key}" aria-pressed="${state.theme === key}">
          <span style="background:linear-gradient(135deg, ${SWATCHES[key][0]} 60%, ${SWATCHES[key][1]} 60%)"></span>${name}
        </button>`).join('')}</div>
    </section>
    <section class="card">
      <h2>Weekly off days</h2>
      <p class="mut">Tap to switch. Changes apply from tomorrow.</p>
      <div class="week">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name, i) =>
        `<button data-a="offday" data-v="${i}" aria-pressed="${offDays.includes(i)}">${name}</button>`).join('')}</div>
    </section>
    <section class="card">
      <h2>App</h2>
      ${installed ? '<p>Installed on this device.</p>' : row('install', 'Install app', 'Use it full screen and offline') +
        row('corner', 'Corner shortcut', cornerHidden() ? 'Hidden. Tap to show it again' : 'Shown. Tap to hide it')}
    </section>
    <section class="card">
      <h2>Your data</h2>
      ${row('export', 'Export backup', 'Download everything as a JSON file')}
      ${row('import', 'Import backup', 'Replace current data with a file')}
      ${row('erase', 'Erase everything', 'Start again from today', 'danger')}
      <input type="file" id="file" accept=".json" hidden>
      <p class="mut">Locks work in this browser only. Real tamper-proofing needs a server.</p>
    </section>`;
}
