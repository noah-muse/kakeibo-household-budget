// charts.js — small inline-SVG chart builders. Each takes plain numbers and a
// pixel width (measured from its container by main.js) and returns SVG markup,
// so text stays at its real size on a phone and on a desktop.

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const yen = (n) => (n < 0 ? '−¥' : '¥') + Math.round(Math.abs(n)).toLocaleString('en-US');
const compactYen = (n) => (n >= 1000 ? '¥' + Math.round(n / 1000).toLocaleString('en-US') + 'k' : yen(n));

/**
 * Horizontal bars: one row per category, the bar its spend, a tick its budget.
 * rows: [{ label, value, budget }]
 */
export function categoryBars(rows, { width = 560, title = 'Spending by category' } = {}) {
  // Wide: label | bar | value on one line. Narrow (phones): label and value
  // on a line of their own, the bar full width beneath, so long names never
  // collide with the bars.
  const narrow = width < 460;
  const rowH = narrow ? 46 : 34;
  const barH = narrow ? 12 : 16;
  const labelW = narrow ? 0 : 156;
  const valueW = narrow ? 0 : 104;
  const barX = labelW;
  const barY = narrow ? 24 : 9;
  const barW = Math.max(60, width - labelW - valueW - (narrow ? 2 : 10));
  const max = niceCeil(Math.max(...rows.map((r) => Math.max(r.value, r.budget))));
  const scale = (v) => (v / max) * barW;
  const height = rows.length * rowH + 22;
  const textY = narrow ? 15 : rowH / 2 + 4;

  // Light gridlines every quarter of the scale, drawn under the bars.
  const quarters = [0, 0.25, 0.5, 0.75, 1];
  const grid = quarters
    .map((f) => `<line class="grid" x1="${(barX + scale(max * f)).toFixed(1)}" x2="${(barX + scale(max * f)).toFixed(1)}" y1="0" y2="${rows.length * rowH}"/>`)
    .join('');

  const body = rows
    .map((r, i) => {
      const y = i * rowH;
      const over = r.value > r.budget;
      const w = Math.max(2, scale(r.value));
      const bx = barX + scale(r.budget);
      const share = Math.round((r.value / r.budget) * 100);
      return `<g class="row${over ? ' is-over' : ''}" transform="translate(0 ${y})">
  <text class="lbl" x="0" y="${textY}">${esc(r.label)}</text>
  <rect class="track" x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="3"/>
  <rect class="bar" x="${barX}" y="${barY}" width="${w.toFixed(1)}" height="${barH}" rx="3"/>
  <line class="budget" x1="${bx.toFixed(1)}" x2="${bx.toFixed(1)}" y1="${barY - 4}" y2="${barY + barH + 4}"/>
  <text class="val" x="${width}" y="${textY}" text-anchor="end">${yen(r.value)}<tspan class="share" dx="6">${share}%</tspan></text>
  <title>${esc(r.label)}: ${yen(r.value)} of ${yen(r.budget)} budget (${share}%)</title>
</g>`;
    })
    .join('');

  const ticks = quarters
    .map((f) => {
      const x = barX + scale(max * f);
      const anchor = f === 0 ? 'start' : f === 1 && narrow ? 'end' : 'middle';
      return `<text class="tick" x="${x.toFixed(1)}" y="${rows.length * rowH + 16}" text-anchor="${anchor}">${compactYen(max * f)}</text>`;
    })
    .join('');

  return `<svg class="chart chart-bars" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">${grid}${body}${ticks}</svg>`;
}

/** Round a maximum up to a tidy axis end (¥40k, ¥75k, ¥80k…). */
function niceCeil(v) {
  const step = v > 200000 ? 50000 : v > 50000 ? 10000 : 5000;
  return Math.ceil((v * 1.02) / step) * step;
}

/** Whole-number percentages that always add up to 100 (largest remainder). */
export function roundShares(values) {
  const total = values.reduce((a, v) => a + v, 0) || 1;
  const raw = values.map((v) => (v / total) * 100);
  const out = raw.map(Math.floor);
  let short = 100 - out.reduce((a, v) => a + v, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; short > 0; k++, short--) out[order[k % order.length][1]]++;
  return out;
}

let clipSeq = 0;

/**
 * Where each month's income went: one stacked column per month — spent,
 * saved and left over — the three adding up to that month's income.
 * months: [{ label, income, parts: [{ label, value, cls }], active }]
 */
export function incomeColumns(months, { width = 560, height = 220, title = 'Where the income went' } = {}) {
  const top = 22;
  const bottom = 28;
  const plotH = height - top - bottom;
  const max = niceCeil(Math.max(...months.map((m) => m.income)));
  const slotW = width / months.length;
  const colW = Math.min(76, slotW * 0.46);
  const y = (v) => top + plotH - (v / max) * plotH;

  const grid = [0, 0.5, 1]
    .map((f) => `<line class="grid" x1="0" x2="${width}" y1="${y(max * f).toFixed(1)}" y2="${y(max * f).toFixed(1)}"/><text class="tick" x="0" y="${(y(max * f) - 4).toFixed(1)}">${compactYen(max * f)}</text>`)
    .join('');

  const cols = months
    .map((m, i) => {
      const x = slotW * i + (slotW - colW) / 2;
      let acc = 0;
      const rects = m.parts
        .map((p) => {
          const y0 = y(acc + p.value);
          const h = y(acc) - y0;
          acc += p.value;
          return `<g class="part ${esc(p.cls)}"><rect x="${x.toFixed(1)}" y="${y0.toFixed(1)}" width="${colW.toFixed(1)}" height="${Math.max(0, h - 1).toFixed(1)}"/><title>${esc(m.label)} · ${esc(p.label)}: ${yen(p.value)}</title></g>`;
        })
        .join('');
      return `<g class="col${m.active ? ' is-active' : ''}">${rects}
  <text class="val" x="${(x + colW / 2).toFixed(1)}" y="${(y(m.income) - 6).toFixed(1)}" text-anchor="middle">${compactYen(m.income)}</text>
  <text class="col-lbl" x="${(x + colW / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle">${esc(m.label)}</text></g>`;
    })
    .join('');

  return `<svg class="chart chart-cols" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">${grid}${cols}</svg>`;
}

/**
 * One stacked bar split into segments, percentages printed where they fit.
 * segments: [{ label, value, cls }]
 */
export function stackedBar(segments, { width = 560, height = 36, title = 'Split' } = {}) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const gap = 2;
  const usable = width - gap * (segments.length - 1);
  const shares = roundShares(segments.map((s) => s.value));
  let x = 0;
  const parts = segments
    .map((s, i) => {
      const w = (s.value / total) * usable;
      const pct = shares[i];
      const label = w > 42 ? `<text x="${(x + w / 2).toFixed(1)}" y="${height / 2 + 4}" text-anchor="middle">${pct}%</text>` : '';
      const out = `<g class="part ${esc(s.cls)}"><rect x="${x.toFixed(1)}" y="0" width="${Math.max(0, w).toFixed(1)}" height="${height}"/>${label}<title>${esc(s.label)}: ${yen(s.value)} (${pct}%)</title></g>`;
      x += w + gap;
      return out;
    })
    .join('');
  const clip = `stack-clip-${++clipSeq}`;
  return `<svg class="chart chart-stack" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}"><defs><clipPath id="${clip}"><rect width="${width}" height="${height}" rx="6"/></clipPath></defs><g clip-path="url(#${clip})">${parts}</g></svg>`;
}
