// views.js — page templates. Each page is a function of the app state that
// returns HTML; the small "fragment" functions are re-used by main.js to
// update one region live (a filtered table, a calculator result).

import {
  HOUSEHOLD, TODAY, CURRENT_MONTH, PILLARS, CATEGORIES, BILLS, PAYDAYS, HOLIDAYS, GOALS, SAVINGS_SPLIT, MONTHS,
  BUDGET_TOTAL, sum, categoryById, pillarById, pillarOf, monthById, summarize, averageSpend, billDueIn,
} from './data.js';
import { categoryBars, stackedBar, incomeColumns, roundShares } from './charts.js';

// ---------------------------------------------------------------------------
// Formatting

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const yen = (n) => (n < 0 ? '−¥' : '¥') + Math.round(Math.abs(n)).toLocaleString('en-US');
const pct = (r, digits = 0) => (r * 100).toFixed(digits) + '%';
const num = (s) => `<span class="num">${s}</span>`;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const parseDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d || 1));
};
const fmtDay = (iso) => {
  const d = parseDate(iso);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()].slice(0, 3)}`;
};
const fmtMonth = (d) => `${MONTH_NAMES[d.getUTCMonth()].slice(0, 3)} ${d.getUTCFullYear()}`;
const addMonths = (iso, n) => {
  const d = parseDate(iso);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
};
const ordinal = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

const pillarTag = (id) => `<span class="tag tag-${id}">${esc(pillarById(id).name)}</span>`;

function meter(value, max, { over = false, label = '' } = {}) {
  const r = max > 0 ? Math.min(1, value / max) : 1;
  return `<div class="meter${over ? ' is-over' : ''}" role="meter" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}" aria-label="${esc(label)}"><span style="width:${(r * 100).toFixed(1)}%"></span></div>`;
}

function statusLabel(c) {
  if (c.fixed) return `<span class="status status-fixed">Fixed</span>`;
  if (c.remaining < 0) return `<span class="status status-over">${yen(-c.remaining)} over</span>`;
  return `<span class="status status-under">${yen(c.remaining)} under</span>`;
}

function monthSwitcher(current) {
  return `<div class="seg" role="group" aria-label="Choose month">${MONTHS.map(
    (m) => `<button type="button" data-month="${m.id}" aria-pressed="${m.id === current}">${m.short}<span class="seg-year"> 2026</span></button>`,
  ).join('')}</div>`;
}

function pageHead({ eyebrow, title, lede, aside = '' }) {
  return `<header class="page-head">
  <div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}</div>
  ${aside}
</header>`;
}

// ---------------------------------------------------------------------------
// Charts, mounted by main.js once their container's width is known

export const charts = {
  categories(state, width) {
    const s = summarize(state.month);
    const rows = s.byCat.filter((c) => !c.fixed).map((c) => ({ label: c.name, value: c.spent, budget: c.budget }));
    return categoryBars(rows, { width, title: `Spending by category, ${s.month.label}` });
  },
  pillars(state, width) {
    const s = summarize(state.month);
    return stackedBar(s.byPillar.map((p) => ({ label: p.name, value: p.value, cls: p.id })), { width, title: 'Kakeibo four pillars split' });
  },
  income(state, width) {
    const months = MONTHS.map((m) => {
      const s = summarize(m.id);
      return {
        label: m.short,
        income: s.income,
        active: m.id === state.month,
        parts: [
          { label: 'Spent', value: s.spent, cls: 'needs' },
          { label: 'Saved', value: s.savings, cls: 'culture' },
          { label: 'Left over', value: Math.max(0, s.left), cls: 'extras' },
        ],
      };
    });
    return incomeColumns(months, { width, title: 'Income split into spent, saved and left over, September to November' });
  },
  savingsSplit(state, width) {
    return stackedBar(SAVINGS_SPLIT.map((x, i) => ({ label: x.label, value: x.amount, cls: ['needs', 'wants', 'culture', 'extras'][i] })), { width, height: 30, title: 'Monthly savings split' });
  },
};
const slot = (key, label) => `<div class="chart-slot" data-chart="${key}" aria-label="${esc(label)}"></div>`;

// ---------------------------------------------------------------------------
// Dashboard

function kpi(label, value, foot, cls = '') {
  return `<div class="kpi ${cls}"><p class="kpi-label">${label}</p><p class="kpi-value num">${value}</p><p class="kpi-foot">${foot}</p></div>`;
}

/** The next payday of each earner after TODAY. */
function nextPaydays() {
  const today = parseDate(TODAY);
  return PAYDAYS.map((p) => {
    let d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), p.day));
    if (d <= today) d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, p.day));
    return { ...p, date: d };
  }).sort((a, b) => a.date - b.date);
}
const fmtDate = (d) => `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()].slice(0, 3)}`;

function upcomingBills(n = 3) {
  const today = parseDate(TODAY);
  const out = [];
  for (let k = 0; out.length < n && k < 3; k++) {
    const y = today.getUTCFullYear();
    const m = today.getUTCMonth() + k;
    const sorted = [...BILLS].sort((a, b) => a.day - b.day);
    for (const b of sorted) {
      const due = new Date(Date.UTC(y, m, b.day));
      if (due <= today || !billDueIn(b, due.getUTCMonth() + 1)) continue;
      out.push({ ...b, due });
      if (out.length === n) break;
    }
  }
  return out;
}

export function txRow(x, { compact = false } = {}) {
  const c = categoryById(x.cat);
  if (compact) {
    return `<li class="tx-item"><div><p class="tx-note">${esc(x.note)}</p><p class="tx-meta">${fmtDay(x.date)} · ${esc(c.name)} · ${esc(x.who)}</p></div><p class="tx-amt num">${yen(x.amount)}</p></li>`;
  }
  return `<tr>
  <td data-label="Date" class="nowrap">${fmtDay(x.date)}</td>
  <td data-label="Note" class="tx-note-cell">${esc(x.note)}</td>
  <td data-label="Category">${esc(c.name)}</td>
  <td data-label="Pillar">${pillarTag(pillarOf(x))}</td>
  <td data-label="Paid by">${esc(x.who)}</td>
  <td data-label="Amount" class="r num">${yen(x.amount)}</td>
</tr>`;
}

export function dashboard(state) {
  const s = summarize(state.month);
  const m = s.month;
  const sideIncome = sum(m.income.filter((i) => !i.source.startsWith('Salary')), (i) => i.amount);
  const recent = [...m.tx].sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount).slice(0, 8);
  const bills = upcomingBills(3);
  const daysLeft = parseDate('2026-11-30').getUTCDate() - parseDate(TODAY).getUTCDate();
  const flexible = s.byCat.filter((c) => !c.fixed);
  const overCount = flexible.filter((c) => c.remaining < 0).length;

  return `${pageHead({
    eyebrow: `Dashboard · ${HOUSEHOLD.name}, ${HOUSEHOLD.city}`,
    title: m.label,
    lede: s.isCurrent
      ? `As of ${fmtDay(TODAY)} — ${daysLeft} days left in the month.`
      : `Month closed. ${overCount ? `${overCount} ${overCount === 1 ? 'category' : 'categories'} ran over budget.` : 'Every category stayed within budget.'}`,
    aside: monthSwitcher(state.month),
  })}
<section class="kpis" aria-label="Month at a glance">
  ${kpi(s.isCurrent ? 'Income this month' : 'Income', yen(s.income), `Two salaries + ${yen(sideIncome)} side income`)}
  ${kpi(s.isCurrent ? 'Spent so far' : 'Spent', yen(s.spent), `${pct(s.budgetUsed)} of the ${yen(BUDGET_TOTAL)} budget`)}
  ${kpi(s.isCurrent ? 'Left to spend' : 'Left over', yen(s.left), `After ${yen(s.savings)} moved to savings`, 'kpi-accent')}
  ${kpi(s.isCurrent ? 'Savings rate so far' : 'Savings rate', pct(s.savingsRate, 1), `${yen(s.savings)} of ${yen(s.income)} income`)}
</section>

<div class="grid grid-2">
  <section class="card" aria-labelledby="h-cat">
    <div class="card-head"><h2 id="h-cat">Spending by category</h2><p class="legend-inline"><span class="key key-bar"></span>Spent <span class="key key-tick"></span>Budget</p></div>
    ${slot('categories', 'Bar chart of spending by category')}
    <p class="fine">Rent (${yen(s.byCat[0].spent)}, fixed) is left out so the other bars stay readable.</p>
  </section>
  <section class="card" aria-labelledby="h-pil">
    <div class="card-head"><h2 id="h-pil">The four pillars</h2><p class="fine">${yen(s.spent)} in total</p></div>
    ${slot('pillars', 'Stacked bar of the four pillars')}
    <ul class="pillar-list">${(() => {
      const shares = roundShares(s.byPillar.map((p) => p.value));
      return s.byPillar
        .map((p, i) => `<li><span class="key key-${p.id}"></span><span class="pl-name">${p.name}</span><span class="pl-q">${p.question}</span><span class="pl-val num">${yen(p.value)}</span><span class="pl-pct num">${shares[i]}%</span></li>`)
        .join('');
    })()}</ul>
    <blockquote class="reflection"><p>${esc(m.reflection)}</p></blockquote>
  </section>
</div>

<section class="section" aria-labelledby="h-health">
  <div class="section-head"><h2 id="h-health">Budget health</h2><a class="more" href="#/budgets">All budgets →</a></div>
  <div class="health-grid">${s.byCat
    .map(
      (c) => `<article class="health${c.remaining < 0 ? ' is-over' : ''}">
    <div class="health-top"><h3>${esc(c.name)}</h3>${statusLabel(c)}</div>
    <p class="health-fig"><span class="num">${yen(c.spent)}</span> <span class="muted">of ${num(yen(c.budget))}</span></p>
    ${meter(c.spent, c.budget, { over: c.remaining < 0, label: `${c.name}: ${pct(c.ratio)} of budget` })}
  </article>`,
    )
    .join('')}</div>
</section>

<div class="grid grid-2">
  <section class="card" aria-labelledby="h-recent">
    <div class="card-head"><h2 id="h-recent">Recent transactions</h2><a class="more" href="#/transactions">All ${m.tx.length} →</a></div>
    <ul class="tx-list">${recent.map((x) => txRow(x, { compact: true })).join('')}</ul>
  </section>
  <section class="card" aria-labelledby="h-bills">
    <div class="card-head"><h2 id="h-bills">Upcoming bills</h2><a class="more" href="#/bills">Calendar →</a></div>
    <ul class="bill-list">${bills
      .map(
        (b) => `<li><div class="bill-date"><span class="bd-m">${MONTH_NAMES[b.due.getUTCMonth()].slice(0, 3)}</span><span class="bd-d num">${b.due.getUTCDate()}</span></div><div><p class="tx-note">${esc(b.name)}</p><p class="tx-meta">${WEEKDAYS[b.due.getUTCDay()]} · ${esc(b.method)} · ${esc(categoryById(b.cat).name)}</p></div><p class="tx-amt num">${b.approx ? '~' : ''}${yen(b.amount)}</p></li>`,
      )
      .join('')}</ul>
    <p class="fine">Next paydays: ${nextPaydays().map((p) => `${p.who}, ${fmtDate(p.date)}`).join(' · ')}.</p>
  </section>
</div>`;
}

// ---------------------------------------------------------------------------
// Transactions

export function filteredTx(state) {
  const m = monthById(state.month);
  const q = state.tx.q.trim().toLowerCase();
  let rows = m.tx.filter((x) => state.tx.cat === 'all' || x.cat === state.tx.cat);
  if (q) rows = rows.filter((x) => `${x.note} ${categoryById(x.cat).name} ${x.who} ${pillarById(pillarOf(x)).name}`.toLowerCase().includes(q));
  const [key, dir] = state.tx.sort.split('-');
  const sign = dir === 'asc' ? 1 : -1;
  rows = [...rows].sort((a, b) => (key === 'amount' ? a.amount - b.amount : a.date.localeCompare(b.date)) * sign || a.note.localeCompare(b.note));
  return rows;
}

export function txResults(state) {
  const rows = filteredTx(state);
  const m = monthById(state.month);
  const total = sum(rows, (x) => x.amount);
  const body = rows.length
    ? rows.map((x) => txRow(x)).join('')
    : `<tr><td colspan="6" class="empty">No ${esc(m.label)} transactions match “${esc(state.tx.q)}”. Try another word or category.</td></tr>`;
  const [sortKey, sortDir] = state.tx.sort.split('-');
  const sortTh = (key, label, cls = '') => {
    const active = sortKey === key;
    const aria = active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none';
    const arrow = active ? (sortDir === 'asc' ? '↑' : '↓') : '↕';
    return `<th scope="col" class="${cls}" aria-sort="${aria}"><button type="button" class="th-sort${active ? ' is-active' : ''}" data-sort="${key}">${label}<span class="th-arrow" aria-hidden="true">${arrow}</span></button></th>`;
  };
  return `<p class="result-count" aria-live="polite">${rows.length} of ${m.tx.length} transactions · ${num(yen(total))}</p>
<div class="table-wrap"><table class="table table-tx">
  <caption class="sr-only">${esc(m.label)} transactions</caption>
  <thead><tr>${sortTh('date', 'Date')}<th scope="col">Note</th><th scope="col">Category</th><th scope="col">Pillar</th><th scope="col">Paid by</th>${sortTh('amount', 'Amount', 'r')}</tr></thead>
  <tbody>${body}</tbody>
  <tfoot><tr><th scope="row" colspan="5">Total${state.tx.cat !== 'all' || state.tx.q ? ' (filtered)' : ''} · ${rows.length} ${rows.length === 1 ? 'entry' : 'entries'}</th><td class="r num">${yen(total)}</td></tr></tfoot>
</table></div>`;
}

export function transactions(state) {
  const s = summarize(state.month);
  return `${pageHead({
    eyebrow: 'Transactions',
    title: `${s.month.label}`,
    lede: `Every yen out of the household account, written down the day it was spent. Income this month: ${yen(s.income)}.`,
    aside: monthSwitcher(state.month),
  })}
<section class="card">
  <form class="filters" id="tx-filters" role="search" onsubmit="return false">
    <label class="field"><span>Category</span><select id="tx-cat">
      <option value="all"${state.tx.cat === 'all' ? ' selected' : ''}>All categories</option>
      ${CATEGORIES.map((c) => `<option value="${c.id}"${state.tx.cat === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}
    </select></label>
    <label class="field field-grow"><span>Search</span><input id="tx-q" type="search" placeholder="e.g. groceries, Mika, extras" value="${esc(state.tx.q)}" autocomplete="off"></label>
    <label class="field"><span>Sort</span><select id="tx-sort">
      ${[['date-desc', 'Newest first'], ['date-asc', 'Oldest first'], ['amount-desc', 'Largest amount'], ['amount-asc', 'Smallest amount']]
        .map(([v, l]) => `<option value="${v}"${state.tx.sort === v ? ' selected' : ''}>${l}</option>`)
        .join('')}
    </select></label>
  </form>
  <div id="tx-results">${txResults(state)}</div>
</section>
<section class="grid grid-3 section" aria-label="Who paid">
  ${s.byWho.map((w) => `<div class="kpi kpi-small"><p class="kpi-label">Paid by ${w.who}</p><p class="kpi-value num">${yen(w.value)}</p><p class="kpi-foot">${pct(w.value / s.spent)} of the month’s spending</p></div>`).join('')}
</section>`;
}

// ---------------------------------------------------------------------------
// Budgets

/** Categories it makes sense to trim in the what-if (not rent or bills-only ones). */
export const WHATIF_CATS = ['dining', 'groceries', 'clothing', 'culture'];

export function whatIfResult(state) {
  const { pct: cut, cat } = state.whatIf;
  const c = categoryById(cat);
  const avg = averageSpend(cat);
  const monthly = avg * (cut / 100);
  const yearly = monthly * 12;
  const trip = GOALS.find((g) => g.id === 'hokkaido');
  const gap = trip.target - trip.saved;
  const before = Math.ceil(gap / trip.monthly);
  const after = Math.ceil(gap / (trip.monthly + monthly));
  return `<div class="whatif-out">
  <div><p class="kpi-label">New monthly spend</p><p class="big num">${yen(avg - monthly)}</p></div>
  <div><p class="kpi-label">Saved a month</p><p class="big num">${yen(monthly)}</p></div>
  <div><p class="kpi-label">Saved per year</p><p class="big big-accent num">${yen(yearly)}</p></div>
</div>
<p class="fine">Based on the Sep–Nov average for ${esc(c.name.toLowerCase())} of ${yen(avg)} a month. ${cut > 0 ? `Put towards the Hokkaido trip, it would arrive in ${after} ${after === 1 ? 'month' : 'months'} instead of ${before}.` : 'Move the slider to see the effect.'}</p>`;
}

export function budgets(state) {
  const s = summarize(state.month);
  const flexible = s.byCat.filter((c) => !c.fixed);
  const flexBudget = sum(flexible, (c) => c.budget);
  const flexSpent = sum(flexible, (c) => c.spent);
  return `${pageHead({
    eyebrow: 'Budgets',
    title: `Budget vs actual · ${s.month.label}`,
    lede: `Nine categories, one ${yen(BUDGET_TOTAL)} monthly budget. Savings (${yen(s.savings)}) are moved out on payday and kept separate.`,
    aside: monthSwitcher(state.month),
  })}
<section class="kpis" aria-label="Budget totals">
  ${kpi('Total budget', yen(BUDGET_TOTAL), `Rent ${yen(s.byCat[0].budget)} + ${yen(flexBudget)} flexible`)}
  ${kpi('Spent', yen(s.spent), `${pct(s.budgetUsed)} of the total budget`)}
  ${kpi('Flexible spending', yen(flexSpent), `${yen(flexBudget - flexSpent)} ${flexBudget >= flexSpent ? 'under' : 'over'} across eight categories`, 'kpi-accent')}
  ${kpi('Savings transfer', yen(s.savings), 'Separate from the budget')}
</section>
<section class="card">
  <div class="table-wrap"><table class="table table-budget">
    <caption class="sr-only">Budget versus actual by category, ${esc(s.month.label)}</caption>
    <thead><tr><th scope="col">Category</th><th scope="col" class="r">Budget</th><th scope="col" class="r">Spent</th><th scope="col" class="col-meter">Progress</th><th scope="col" class="r">Status</th></tr></thead>
    <tbody>${s.byCat
      .map(
        (c) => `<tr class="${c.remaining < 0 ? 'is-over' : ''}">
      <th scope="row" data-label="Category"><span class="cat-name">${esc(c.name)}</span> ${pillarTag(c.pillar)}<span class="cat-note">${esc(c.note)}</span></th>
      <td data-label="Budget" class="r num">${yen(c.budget)}</td>
      <td data-label="Spent" class="r num">${yen(c.spent)}</td>
      <td data-label="Progress" class="col-meter">${meter(c.spent, c.budget, { over: c.remaining < 0, label: `${c.name} progress` })}<span class="meter-pct num">${pct(c.ratio)}</span></td>
      <td data-label="Status" class="r">${statusLabel(c)}</td>
    </tr>`,
      )
      .join('')}</tbody>
    <tfoot><tr><th scope="row">Total</th><td class="r num">${yen(BUDGET_TOTAL)}</td><td class="r num">${yen(s.spent)}</td><td class="col-meter">${meter(s.spent, BUDGET_TOTAL, { label: 'Total progress' })}<span class="meter-pct num">${pct(s.budgetUsed)}</span></td><td class="r">${statusLabel({ remaining: BUDGET_TOTAL - s.spent })}</td></tr></tfoot>
  </table></div>
</section>
<div class="grid grid-2 section">
  <section class="card whatif" aria-labelledby="h-whatif">
    <h2 id="h-whatif">What if we spent less?</h2>
    <div class="whatif-controls">
      <label class="field"><span>Category</span><select id="whatif-cat">${WHATIF_CATS.map((id) => `<option value="${id}"${state.whatIf.cat === id ? ' selected' : ''}>${esc(categoryById(id).name)}</option>`).join('')}</select></label>
      <label class="field field-range"><span>Cut it by <output id="whatif-pct" for="whatif" class="num">${state.whatIf.pct}%</output></span>
        <input id="whatif" type="range" min="0" max="50" step="5" value="${state.whatIf.pct}" aria-valuetext="${state.whatIf.pct} percent">
      </label>
    </div>
    <div id="whatif-result">${whatIfResult(state)}</div>
  </section>
  <section class="card" aria-labelledby="h-income">
    <div class="card-head"><h2 id="h-income">Where the income went</h2><p class="legend-inline"><span class="key key-needs"></span>Spent <span class="key key-culture"></span>Saved <span class="key key-extras"></span>Left over</p></div>
    ${slot('income', 'Column chart of income split into spent, saved and left over')}
  </section>
</div>`;
}

// ---------------------------------------------------------------------------
// Goals

/** Months until a goal is met at its monthly rate, counting from November. */
export function goalPlan(goal, extra = 0) {
  const saved = goal.saved + Math.max(0, extra);
  const remaining = Math.max(0, goal.target - saved);
  const months = remaining === 0 ? 0 : goal.monthly > 0 ? Math.ceil(remaining / goal.monthly) : Infinity;
  const date = Number.isFinite(months) ? addMonths(CURRENT_MONTH + '-01', months) : null;
  return { saved, remaining, ratio: saved / goal.target, months, date };
}

export function goalResult(goal, extra) {
  const p = goalPlan(goal, extra);
  const base = goalPlan(goal, 0);
  if (goal.reached) {
    return `<p class="calc-out">Already reached in ${fmtMonth(parseDate(goal.reached + '-01'))}. ${extra > 0 ? `An extra ${yen(extra)} would take it to ${pct(p.ratio)} — better moved to the emergency fund.` : 'No further contributions planned.'}</p>`;
  }
  const sooner = base.months - p.months;
  return `<p class="calc-out">With ${yen(extra)} more: <strong class="num">${pct(p.ratio)}</strong> saved, ${p.months === 0 ? '<strong>goal reached now</strong>' : `<strong class="num">${p.months}</strong> ${p.months === 1 ? 'month' : 'months'} to go (${fmtMonth(p.date)})`}${sooner > 0 && extra > 0 ? ` — ${sooner} ${sooner === 1 ? 'month' : 'months'} sooner` : ''}.</p>`;
}

export function goals(state) {
  const totalSaved = sum(GOALS, (g) => g.saved);
  const totalTarget = sum(GOALS, (g) => g.target);
  const monthlyToGoals = sum(SAVINGS_SPLIT, (x) => x.amount);
  return `${pageHead({
    eyebrow: 'Savings goals',
    title: 'What we are saving for',
    lede: `${yen(totalSaved)} saved towards ${yen(totalTarget)} across four goals. Each payday ${yen(monthlyToGoals)} leaves the household account first.`,
  })}
<section class="card" aria-labelledby="h-split">
  <div class="card-head"><h2 id="h-split">Where the monthly ${yen(monthlyToGoals)} goes</h2></div>
  ${slot('savingsSplit', 'Stacked bar of the monthly savings split')}
  <ul class="pillar-list pillar-list-row">${SAVINGS_SPLIT.map((x, i) => `<li><span class="key key-${['needs', 'wants', 'culture', 'extras'][i]}"></span><span class="pl-name">${esc(x.label)}</span><span class="pl-val num">${yen(x.amount)}</span></li>`).join('')}</ul>
</section>
<div class="goal-grid section">${GOALS.map((g) => {
    const p = goalPlan(g, state.goalExtra[g.id] || 0);
    const base = goalPlan(g, 0);
    return `<article class="card goal${g.reached ? ' is-reached' : ''}" data-goal="${g.id}" aria-labelledby="h-goal-${g.id}">
    <div class="goal-top"><h2 id="h-goal-${g.id}">${esc(g.name)}</h2><span class="status ${g.reached ? 'status-done' : 'status-under'}">${g.reached ? 'Reached' : `${base.months} months to go`}</span></div>
    <p class="goal-note">${esc(g.note)}</p>
    <div class="goal-fig"><p class="big num">${pct(base.ratio)}</p><p><span class="num">${yen(g.saved)}</span> <span class="muted">of ${num(yen(g.target))}</span></p></div>
    ${meter(g.saved, g.target, { label: `${g.name}: ${pct(base.ratio)} saved` })}
    <dl class="goal-facts">
      <div><dt>Monthly</dt><dd class="num">${g.monthly ? yen(g.monthly) : '—'}</dd></div>
      <div><dt>Still needed</dt><dd class="num">${yen(base.remaining)}</dd></div>
      <div><dt>${g.reached ? 'Reached' : 'Projected'}</dt><dd>${g.reached ? fmtMonth(parseDate(g.reached + '-01')) : fmtMonth(base.date)}</dd></div>
    </dl>
    <div class="goal-calc">
      <label class="field"><span>Add a one-off contribution (¥)</span><input type="number" inputmode="numeric" min="0" step="1000" value="${state.goalExtra[g.id] || ''}" placeholder="e.g. 50000" data-goal-extra="${g.id}"></label>
      <div class="goal-result" id="goal-result-${g.id}" aria-live="polite">${goalResult(g, state.goalExtra[g.id] || 0)}</div>
    </div>
  </article>`;
  }).join('')}</div>`;
}

// ---------------------------------------------------------------------------
// Bills & calendar

export function bills(state) {
  const m = monthById(CURRENT_MONTH);
  const monthNo = 11;
  const due = BILLS.filter((b) => billDueIn(b, monthNo));
  const paid = due.map((b) => ({ b, tx: m.tx.find((x) => x.bill === b.id) }));
  const paidTotal = sum(paid.filter((p) => p.tx), (p) => p.tx.amount);
  const typicalMonthly = sum(BILLS, (b) => (b.months ? (b.amount * b.months.length) / 12 : b.amount));

  const first = parseDate('2026-11-01');
  const lead = first.getUTCDay();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<div class="cal-cell is-blank" aria-hidden="true"></div>');
  for (let d = 1; d <= 30; d++) {
    const iso = `2026-11-${String(d).padStart(2, '0')}`;
    const wd = (lead + d - 1) % 7;
    const dayBills = due.filter((b) => b.day === d);
    const pay = PAYDAYS.find((p) => p.day === d);
    const holiday = HOLIDAYS[iso];
    const events = [
      ...(pay ? [`<li class="ev ev-pay">Payday · ${pay.who}</li>`] : []),
      ...dayBills.map((b) => `<li class="ev ev-bill"><span class="ev-name">${esc(b.name.replace(/ \(.+\)/, ''))}</span> <span class="num">${yen(paid.find((p) => p.b === b)?.tx?.amount ?? b.amount)}</span></li>`),
    ];
    cells.push(`<div class="cal-cell${wd === 0 || wd === 6 || holiday ? ' is-weekend' : ''}${iso === TODAY ? ' is-today' : ''}${events.length ? ' has-events' : ''}">
      <p class="cal-day"><span class="num">${d}</span>${holiday ? `<span class="cal-hol">${holiday}</span>` : ''}${iso === TODAY ? '<span class="cal-hol">Today</span>' : ''}</p>
      <p class="cal-dots" aria-hidden="true">${pay ? '<i class="dot dot-pay"></i>' : ''}${dayBills.map(() => '<i class="dot dot-bill"></i>').join('')}</p>
      ${events.length ? `<ul class="cal-events">${events.join('')}</ul>` : ''}
    </div>`);
  }

  return `${pageHead({
    eyebrow: 'Bills & calendar',
    title: 'Recurring bills',
    lede: `Ten regular bills, about ${yen(typicalMonthly)} a month on average. Metered bills (~) vary with the season.`,
  })}
<section class="kpis" aria-label="Bill totals">
  ${kpi('Typical month', yen(typicalMonthly), 'Water averaged over two months')}
  ${kpi('Paid in November', yen(paidTotal), `${paid.filter((p) => p.tx).length} of ${due.length} bills due this month`, 'kpi-accent')}
  ${kpi('Paydays', '10th · 25th', `${yen(sum(m.income.filter((i) => i.source.startsWith('Salary')), (i) => i.amount))} in salaries`)}
  ${(() => {
    const next = upcomingBills(1)[0];
    return kpi('Next bill', fmtDate(next.due), `${esc(next.name)}, ${yen(next.amount)}`);
  })()}
</section>
<div class="grid grid-bills">
  <section class="card" aria-labelledby="h-billtable">
    <h2 id="h-billtable">Bill schedule</h2>
    <div class="table-wrap"><table class="table table-bills">
      <caption class="sr-only">Recurring bills</caption>
      <thead><tr><th scope="col">Bill</th><th scope="col">Due</th><th scope="col" class="r">Usual</th><th scope="col">November</th></tr></thead>
      <tbody>${[...BILLS]
        .sort((a, b) => a.day - b.day)
        .map((b) => {
          const tx = m.tx.find((x) => x.bill === b.id);
          return `<tr>
        <th scope="row" data-label="Bill"><span class="cat-name">${esc(b.name)}</span><span class="cat-note">${esc(categoryById(b.cat).name)} · ${esc(b.method)}</span></th>
        <td data-label="Due">${ordinal(b.day)}${b.months ? ', even months' : ''}<span class="cat-note">${esc(b.freq)}</span></td>
        <td data-label="Usual" class="r num">${b.approx ? '~' : ''}${yen(b.amount)}</td>
        <td data-label="November">${tx ? `<span class="status status-done">Paid</span> <span class="num">${yen(tx.amount)}</span>` : '<span class="status status-fixed">Not due</span>'}</td>
      </tr>`;
        })
        .join('')}</tbody>
    </table></div>
  </section>
  <section class="card" aria-labelledby="h-cal">
    <div class="card-head"><h2 id="h-cal">November 2026</h2><p class="legend-inline"><i class="dot dot-pay"></i>Payday <i class="dot dot-bill"></i>Bill</p></div>
    <div class="cal" role="grid" aria-labelledby="h-cal">
      ${WEEKDAYS.map((w) => `<div class="cal-head" role="columnheader">${w}</div>`).join('')}
      ${cells.join('')}
    </div>
  </section>
</div>`;
}

// ---------------------------------------------------------------------------
// Calculators

export function savingsPlan({ goal, start, monthly, rate }) {
  const r = rate / 100 / 12;
  let bal = start;
  let months = 0;
  let interest = 0;
  while (bal < goal && months < 1200) {
    const i = bal * r;
    interest += i;
    bal += i + monthly;
    months++;
  }
  return { months: bal >= goal ? months : Infinity, interest, finish: bal >= goal ? addMonths(CURRENT_MONTH + '-01', months) : null };
}

export function savingsResult(input) {
  const p = savingsPlan(input);
  if (input.goal <= input.start) return `<p class="calc-big">Already there</p><p class="fine">You have saved at least the goal amount.</p>`;
  if (!Number.isFinite(p.months)) return `<p class="calc-big">Not reachable</p><p class="fine">Add a monthly saving to reach ${yen(input.goal)}.</p>`;
  const y = Math.floor(p.months / 12);
  const mo = p.months % 12;
  return `<dl class="calc-results">
  <div><dt>Months needed</dt><dd class="calc-big num">${p.months}</dd><dd class="fine">${y ? `${y} yr ` : ''}${mo ? `${mo} mo` : ''}</dd></div>
  <div><dt>Finish date</dt><dd class="calc-big">${fmtMonth(p.finish)}</dd><dd class="fine">Counting from November 2026</dd></div>
  <div><dt>Interest earned</dt><dd class="calc-big num">${yen(p.interest)}</dd><dd class="fine">Compounded monthly</dd></div>
</dl>`;
}

export function loanPlan({ principal, rate, years }) {
  const n = Math.round(years * 12);
  const r = rate / 100 / 12;
  if (n <= 0 || principal <= 0) return { monthly: 0, total: 0, interest: 0, n: 0 };
  const monthly = r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
  const total = monthly * n;
  return { monthly, total, interest: total - principal, n };
}

export function loanResult(input) {
  const p = loanPlan(input);
  if (!p.n) return `<p class="calc-big">—</p><p class="fine">Enter a loan amount and a term of at least one month.</p>`;
  return `<dl class="calc-results">
  <div><dt>Monthly payment</dt><dd class="calc-big num">${yen(p.monthly)}</dd><dd class="fine">${p.n} payments</dd></div>
  <div><dt>Total interest</dt><dd class="calc-big num">${yen(p.interest)}</dd><dd class="fine">${pct(p.interest / input.principal, 1)} of the loan</dd></div>
  <div><dt>Total repaid</dt><dd class="calc-big num">${yen(p.total)}</dd><dd class="fine">Principal + interest</dd></div>
</dl>`;
}

export const CALC_DEFAULTS = {
  save: { goal: 1200000, start: 864000, monthly: 40000, rate: 0.2 },
  loan: { principal: 2400000, rate: 2.9, years: 5 },
};

function numField(form, key, label, value, { step = 1000, min = 0, suffix = '' } = {}) {
  return `<label class="field"><span>${label}</span><span class="input-affix">${suffix === '¥' ? '<b aria-hidden="true">¥</b>' : ''}<input type="number" inputmode="decimal" name="${key}" data-calc="${form}" value="${value}" min="${min}" step="${step}" required>${suffix && suffix !== '¥' ? `<b aria-hidden="true">${suffix}</b>` : ''}</span></label>`;
}

export function tools(state) {
  const s = state.calc.save;
  const l = state.calc.loan;
  return `${pageHead({
    eyebrow: 'Calculators',
    title: 'Plan it before you spend it',
    lede: 'Two calculators the family uses at the month-end review. Defaults are filled in from the car fund.',
  })}
<div class="grid grid-2">
  <section class="card calc" aria-labelledby="h-calc-save">
    <div class="card-head"><h2 id="h-calc-save">Savings-goal calculator</h2><button type="button" class="btn-quiet" data-reset="save">Reset</button></div>
    <p class="fine">How long until a goal is met, with optional interest.</p>
    <form class="calc-form" id="calc-save" onsubmit="return false">
      ${numField('save', 'goal', 'Goal amount', s.goal, { suffix: '¥' })}
      ${numField('save', 'start', 'Already saved', s.start, { suffix: '¥' })}
      ${numField('save', 'monthly', 'Monthly saving', s.monthly, { suffix: '¥' })}
      ${numField('save', 'rate', 'Interest (optional)', s.rate, { step: 0.1, suffix: '% / yr' })}
    </form>
    <div class="calc-panel" id="calc-save-out" aria-live="polite">${savingsResult(s)}</div>
  </section>
  <section class="card calc" aria-labelledby="h-calc-loan">
    <div class="card-head"><h2 id="h-calc-loan">Loan calculator</h2><button type="button" class="btn-quiet" data-reset="loan">Reset</button></div>
    <p class="fine">Standard amortisation: equal monthly payments.</p>
    <form class="calc-form" id="calc-loan" onsubmit="return false">
      ${numField('loan', 'principal', 'Loan amount', l.principal, { step: 10000, suffix: '¥' })}
      ${numField('loan', 'rate', 'Annual rate', l.rate, { step: 0.1, suffix: '%' })}
      ${numField('loan', 'years', 'Term', l.years, { step: 1, min: 1, suffix: 'years' })}
    </form>
    <div class="calc-panel" id="calc-loan-out" aria-live="polite">${loanResult(l)}</div>
  </section>
</div>`;
}

// ---------------------------------------------------------------------------
// About

export function about() {
  const steps = [
    ['How much money do we have?', 'Income lands on the 10th and the 25th. We write the month’s total at the top of the page before anything else.'],
    ['How much would we like to save?', 'We decide the savings transfer first — ¥150,000 — and move it out on payday so it is never “spare”.'],
    ['How much are we actually spending?', 'Every purchase gets a line and a pillar. Ten minutes on Sunday evening keeps the list honest.'],
    ['How can we improve?', 'At month-end we write two sentences: what went well, and one change for next month.'],
  ];
  return `${pageHead({
    eyebrow: 'About & method',
    title: 'How the Aoyamas run kakeibo',
    lede: 'Kakeibo (家計簿, “household ledger”) is a Japanese way of budgeting by hand, first published by Hani Motoko in 1904. It asks you to notice spending, not to track it to death.',
  })}
<div class="grid grid-about">
  <section class="card prose" aria-labelledby="h-q">
    <h2 id="h-q">The four questions</h2>
    <ol class="steps">${steps.map(([q, a]) => `<li><h3>${q}</h3><p>${a}</p></li>`).join('')}</ol>
  </section>
  <section class="card prose" aria-labelledby="h-rhythm">
    <h2 id="h-rhythm">Our rhythm</h2>
    <h3>The weekly 10-minute review</h3>
    <p>Sunday after dinner, Haruto reads out the week’s receipts and Mika enters them. Each line gets one of the four pillars. If a category is past 75% before the 20th, we say so out loud and agree what to skip.</p>
    <h3>The month-end reflection</h3>
    <p>On the last weekend we compare budget with actual, carry any buffer to the emergency fund, and write the note you see on the dashboard. We change at most one budget at a time.</p>
    <h3>The four pillars</h3>
    <ul class="pillar-defs">${PILLARS.map((p) => `<li><span class="key key-${p.id}"></span><strong>${p.name}</strong> — ${p.desc} <em>${p.question}</em></li>`).join('')}</ul>
  </section>
</div>
<section class="card section" aria-labelledby="h-cats">
  <h2 id="h-cats">Our categories</h2>
  <div class="table-wrap"><table class="table">
    <caption class="sr-only">Budget categories</caption>
    <thead><tr><th scope="col">Category</th><th scope="col">Pillar</th><th scope="col">What goes in it</th><th scope="col" class="r">Monthly budget</th></tr></thead>
    <tbody>${CATEGORIES.map((c) => `<tr><th scope="row" data-label="Category">${esc(c.name)}</th><td data-label="Pillar">${pillarTag(c.pillar)}</td><td data-label="What goes in it">${esc(c.note)}</td><td data-label="Budget" class="r num">${yen(c.budget)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row" colspan="3">Total</th><td class="r num">${yen(BUDGET_TOTAL)}</td></tr></tfoot>
  </table></div>
</section>
<section class="card section note" aria-labelledby="h-note">
  <h2 id="h-note">A worked example</h2>
  <p>The ${HOUSEHOLD.name} — ${HOUSEHOLD.members.map((p) => `${p.name} (${p.role.split(',')[0].toLowerCase()})`).join(', ')} — and every figure on this site are invented to show the method end to end. The numbers are realistic for a family in ${HOUSEHOLD.ward}, ${HOUSEHOLD.city}, in 2026, and every total is computed from the same ledger, so the pages agree with each other.</p>
</section>`;
}

export function notFound() {
  return `${pageHead({ eyebrow: 'Not found', title: 'That page is not in the ledger', lede: '<a href="#/">Back to the dashboard</a>' })}`;
}
