// The two visuals: calendar heatmap and line chart.
import { RATINGS } from './config.js';
import { formatDay, weekday } from './dates.js';

const shortDay = (day) => new Date(`${day}T12:00Z`)
  .toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function describe(info) {
  const date = formatDay(info.day);
  if (info.off) return `${date}: Off Day`;
  if (info.score === null) return `${date}: nothing rated`;
  return `${date}: ${RATINGS[info.level].name}, score ${Math.round(info.score)}`;
}

// Calendar tiles up to 100 days. The 1 year view uses compact week columns.
export function heatmapHTML(days, range) {
  const year = range > 100;
  const blanks = (weekday(days[0].day) + 6) % 7; // weeks start Monday
  const names = year ? '' : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n) => `<small>${n}</small>`).join('');
  const cells = days.map((d) => {
    const fill = d.off ? 'var(--off)' : d.level ? `var(${RATINGS[d.level].color})` : 'var(--bg)';
    const date = Number(d.day.slice(8));
    const label = year ? '' : date === 1 ? shortDay(d.day) : date;
    return `<button class="tile" data-a="cell" title="${describe(d)}" aria-label="${describe(d)}" style="--c:${fill}">${label}</button>`;
  });
  return `<div class="heat ${year ? 'year' : ''}">${names}${'<span></span>'.repeat(blanks)}${cells.join('')}</div>`;
}

// A single trading-style line. Touch or hover to read any day.
export function drawChart(box, points) {
  const value = box.parentElement.querySelector('.big');
  const note = box.parentElement.querySelector('.note');
  if (!points.length) {
    value.textContent = '–';
    note.textContent = 'Your chart starts after your first rating.';
    box.innerHTML = '';
    return;
  }

  // long ranges are averaged over 5 entries so the trend stays readable
  const smooth = points.length > 40;
  const values = points.map((p, i) => {
    if (!smooth) return p.value;
    const part = points.slice(Math.max(0, i - 4), i + 1);
    return part.reduce((sum, q) => sum + q.value, 0) / part.length;
  });

  const width = box.clientWidth;
  const height = 280;
  const plot = width - 32;
  const X = (i) => (points.length === 1 ? plot / 2 : 6 + (i * (plot - 12)) / (points.length - 1));
  const Y = (v) => 12 + (100 - v) * 2.34;
  const line = values.map((v, i) => `${X(i)},${Y(v)}`).join(' ');
  const change = Math.round(values.at(-1) - values[0]);
  const tone = change < 0 ? 'var(--miss)' : 'var(--ac)';

  const show = (i) => {
    value.textContent = Math.round(points[i].value);
    note.textContent = `${formatDay(points[i].day)}, ${points[i].label}`;
  };
  const reset = () => {
    value.textContent = Math.round(points.at(-1).value);
    note.innerHTML = `<b style="color:${tone}">${change >= 0 ? '▲' : '▼'} ${Math.abs(change)}</b> points in this range${smooth ? ' (line shows 5-entry average)' : ''}`;
    box.querySelector('.cross').style.display = 'none';
  };

  box.innerHTML = `<svg height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Score over time">
    <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:${tone};stop-opacity:.35"/><stop offset="1" style="stop-color:${tone};stop-opacity:0"/>
    </linearGradient></defs>
    ${[0, 50, 100].map((v) => `<path d="M0 ${Y(v)}H${plot}" stroke="var(--line)" stroke-dasharray="3 5"/><text x="${width}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--mut)">${v}</text>`).join('')}
    <polygon points="${X(0)},${Y(0)} ${line} ${X(points.length - 1)},${Y(0)}" fill="url(#fade)"/>
    <polyline points="${line}" fill="none" stroke="${tone}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="${X(points.length - 1)}" cy="${Y(values.at(-1))}" r="5" fill="${tone}"/>
    <g class="cross"><path stroke="var(--mut)"/><circle r="6" fill="var(--card)" stroke="${tone}" stroke-width="3"/></g>
    <text x="0" y="${height - 6}" font-size="11" fill="var(--mut)">${shortDay(points[0].day)}</text>
    <text x="${plot}" y="${height - 6}" text-anchor="end" font-size="11" fill="var(--mut)">${shortDay(points.at(-1).day)}</text>
  </svg>`;
  reset();

  const svg = box.querySelector('svg');
  svg.onpointermove = svg.onpointerdown = (e) => {
    const x = e.clientX - svg.getBoundingClientRect().left;
    const step = points.length > 1 ? (plot - 12) / (points.length - 1) : 1;
    const i = Math.max(0, Math.min(points.length - 1, Math.round((x - 6) / step)));
    const cross = svg.querySelector('.cross');
    cross.style.display = 'inline';
    cross.querySelector('path').setAttribute('d', `M${X(i)} 12V${Y(0)}`);
    cross.querySelector('circle').setAttribute('cx', X(i));
    cross.querySelector('circle').setAttribute('cy', Y(values[i]));
    show(i);
  };
  svg.onpointerleave = reset;
}
