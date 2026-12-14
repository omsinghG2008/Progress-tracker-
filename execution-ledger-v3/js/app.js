// Entry point: holds the app state, draws screens and handles input.
import { STORAGE_KEY } from './config.js';
import { addDays, logicalDay, secondsToRollover } from './dates.js';
import { load, save, isValid, upgrade, emptyState } from './store.js';
import { isEditable } from './rules.js';
import { makeDemo } from './demo.js';
import { drawChart } from './charts.js';
import { todayView, analyticsView, demoView, settingsView, daysInRange, chartPoints } from './views.js';
import { showInstall, setCorner, cornerHidden } from './install.js';

const $ = (selector) => document.querySelector(selector);
const TABS = { today: 'Today', stats: 'Stats', demo: 'Demo', settings: 'Settings' };

const app = { state: load(), today: logicalDay(), selected: logicalDay(), tab: 'today', range: 30, scenario: 'mixed', series: '' };
save(app.state); // remembers the start day

function render() {
  document.documentElement.dataset.theme = app.state.theme;
  $('meta[name="theme-color"]').content = getComputedStyle(document.body).backgroundColor;
  $('#dock').innerHTML = Object.entries(TABS).map(([key, label]) =>
    `<button data-a="tab" data-v="${key}" ${app.tab === key ? 'aria-current="page"' : ''}>${label}</button>`).join('');

  // the demo tab shows the same analytics, fed with sample data
  const source = app.tab === 'demo' ? { ...app, state: makeDemo(app.scenario, app.today) } : app;
  const screens = {
    today: () => todayView(app),
    stats: () => analyticsView(app, 'Your stats'),
    demo: () => demoView(app) + analyticsView(source, 'Demo lab'),
    settings: () => settingsView(app),
  };
  $('#view').innerHTML = screens[app.tab]();

  if ($('#chart')) {
    const days = daysInRange(source.state, app.today, app.range);
    drawChart($('#chart'), chartPoints(days, $('#series').value));
    const year = $('.heat.year');
    if (year) year.scrollLeft = year.scrollWidth; // show the newest weeks
  }
  tick();
}

// Runs every second: countdown, dial and the 02:00 rollover.
function tick() {
  const today = logicalDay();
  if (today !== app.today) {
    if (app.selected === app.today) app.selected = today;
    app.today = today;
    render();
    return;
  }
  const left = secondsToRollover();
  const parts = [left / 3600, (left / 60) % 60, left % 60].map((n) => String(Math.floor(n)).padStart(2, '0'));
  if ($('#count')) {
    $('#count').textContent = parts.join(':');
    $('.dial').style.setProperty('--done', `${Math.max(0, 100 - left / 864)}%`);
  }
}

// Every change goes through here, so the lock is checked at the moment of saving.
function change(day, update) {
  if (isEditable(day, logicalDay())) {
    update();
    save(app.state);
  }
  render();
}

function editTask(task) {
  const box = $('#editBox');
  const form = box.querySelector('form');
  ['t', 'c', 'n'].forEach((key) => { form.elements[key].value = task[key] || ''; });
  box.returnValue = '';
  box.onclose = () => {
    const title = form.elements.t.value.trim();
    if (box.returnValue !== 'save' || !title) return;
    change(task.d, () => Object.assign(task, { t: title, c: form.elements.c.value.trim(), n: form.elements.n.value.trim() }));
  };
  box.showModal();
}

function exportData() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(app.state, null, 2)], { type: 'application/json' }));
  link.download = `ledger-${app.today}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const actions = {
  tab: (value) => { app.tab = value; scrollTo(0, 0); render(); },
  range: (value) => { app.range = Number(value); render(); },
  scenario: (value) => { app.scenario = value; render(); },
  move: (value) => { app.selected = addDays(app.selected, Number(value)); render(); },
  cell: (value, button) => { $('#cellInfo').textContent = button.title; },
  day: (value) => change(app.selected, () => {
    const { day } = app.state;
    if (day[app.selected] === Number(value)) delete day[app.selected];
    else day[app.selected] = Number(value);
  }),
  rate: (value, button, task) => change(task.d, () => { task.r = task.r === Number(value) ? 0 : Number(value); }),
  edit: (value, button, task) => editTask(task),
  delete: (value, button, task) => {
    if (!confirm('Delete this task?')) return;
    change(task.d, () => { app.state.tasks = app.state.tasks.filter((t) => t !== task); });
  },
  export: exportData,
  import: () => $('#file').click(),
  install: showInstall,
  erase: () => {
    if (!confirm('Erase all tasks and ratings? Export a backup first if you need them.')) return;
    app.state = { ...emptyState(), theme: app.state.theme };
    save(app.state);
    render();
  },
  theme: (value) => { app.state.theme = value; save(app.state); render(); },
  corner: () => setCorner(cornerHidden()),
  offday: (value) => {
    // starts tomorrow, so a past miss can't be turned into an off day
    const from = addDays(logicalDay(), 1);
    const current = app.state.off.at(-1)[1];
    const day = Number(value);
    const days = current.includes(day) ? current.filter((d) => d !== day) : [...current, day];
    app.state.off = [...app.state.off.filter(([date]) => date < from), [from, days]];
    save(app.state);
    render();
  },
};

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-a]');
  if (!button) return;
  const id = button.closest('[data-id]')?.dataset.id;
  const task = app.state.tasks.find((t) => t.id === id);
  actions[button.dataset.a](button.dataset.v, button, task);
});

document.addEventListener('submit', (event) => {
  if (event.target.id !== 'addForm') return;
  event.preventDefault();
  const { t, c, n } = Object.fromEntries(new FormData(event.target));
  if (!t.trim()) return;
  change(app.selected, () => app.state.tasks.push(
    { id: `t${Date.now().toString(36)}`, d: app.selected, t: t.trim(), c: c.trim(), n: n.trim(), r: 0 }));
});

document.addEventListener('change', async (event) => {
  const el = event.target;
  if (el.id === 'date' && el.value) app.selected = el.value;
  else if (el.id === 'series') app.series = el.value;
  else if (el.id === 'file') {
    try {
      const data = JSON.parse(await el.files[0].text());
      if (!isValid(data)) throw new Error('invalid');
      if (!confirm('Replace all current data with this file?')) return;
      app.state = upgrade(data);
    } catch {
      alert('That is not a valid ledger file. Nothing was changed.');
      return;
    }
  } else return;
  if (el.id === 'file') save(app.state);
  render();
});

// 3D tilt: the dial and stat cards lean towards a mouse pointer
document.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  const card = event.target.closest('.tilt, .hero');
  document.querySelectorAll('.tilt').forEach((el) => { if (el !== card) el.style.transform = ''; });
  if (!card) return;
  const box = card.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5;
  const y = (event.clientY - box.top) / box.height - 0.5;
  if (card.classList.contains('tilt')) card.style.transform = `perspective(500px) rotateX(${-y * 12}deg) rotateY(${x * 12}deg)`;
  else $('.dial').style.cssText += `;--rx:${38 - y * 30}deg;--ry:${x * 40}deg`;
});

document.addEventListener('cornerchange', render);

// keep two open tabs in sync
addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  app.state = load();
  render();
});

let width = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === width) return; // ignore mobile address bar changes
  width = innerWidth;
  render();
});

render();
setInterval(tick, 1000);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
