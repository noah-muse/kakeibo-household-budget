// main.js — hash router, shared state and every interaction on the site.

import { CURRENT_MONTH, GOALS } from './data.js';
import * as V from './views.js';

const ROUTES = {
  '/': { view: V.dashboard, title: 'Dashboard' },
  '/transactions': { view: V.transactions, title: 'Transactions' },
  '/budgets': { view: V.budgets, title: 'Budgets' },
  '/goals': { view: V.goals, title: 'Savings goals' },
  '/bills': { view: V.bills, title: 'Bills & calendar' },
  '/tools': { view: V.tools, title: 'Calculators' },
  '/about': { view: V.about, title: 'About & method' },
};

const state = {
  month: CURRENT_MONTH,
  tx: { cat: 'all', q: '', sort: 'date-desc' },
  whatIf: { pct: 20, cat: 'dining' },
  goalExtra: {},
  calc: structuredClone(V.CALC_DEFAULTS),
};

const main = document.getElementById('main');
const nav = document.getElementById('site-nav');
const navToggle = document.querySelector('.nav-toggle');

const currentPath = () => {
  const raw = location.hash.replace(/^#/, '') || '/';
  return raw.split('?')[0];
};

function mountCharts() {
  for (const el of main.querySelectorAll('[data-chart]')) {
    const draw = V.charts[el.dataset.chart];
    const width = Math.floor(el.clientWidth);
    if (draw && width > 0) el.innerHTML = draw(state, width);
  }
}

function render({ focus = false } = {}) {
  window.__shotReady = false;
  const path = currentPath();
  const route = ROUTES[path];
  main.innerHTML = route ? route.view(state) : V.notFound();
  document.title = `${route ? route.title : 'Not found'} · Kakeibo — Our Household Budget`;
  for (const a of nav.querySelectorAll('a')) {
    if (a.getAttribute('href') === '#' + path) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  mountCharts();
  if (focus) main.focus({ preventScroll: true });
  requestAnimationFrame(() => requestAnimationFrame(() => (window.__shotReady = true)));
}

function setNav(open) {
  navToggle.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('is-open', open);
}

// --- Navigation -------------------------------------------------------------

window.addEventListener('hashchange', () => {
  setNav(false);
  window.scrollTo(0, 0);
  render({ focus: true });
});

navToggle.addEventListener('click', () => setNav(navToggle.getAttribute('aria-expanded') !== 'true'));

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) {
    setNav(false);
    navToggle.focus();
  }
});

// --- Clicks -----------------------------------------------------------------

function refreshCalc(form) {
  const out = document.getElementById(`calc-${form}-out`);
  if (out) out.innerHTML = form === 'save' ? V.savingsResult(state.calc.save) : V.loanResult(state.calc.loan);
}

document.addEventListener('click', (e) => {
  // A click anywhere outside the open phone menu closes it.
  if (nav.classList.contains('is-open') && !e.target.closest('#site-nav, .nav-toggle')) setNav(false);

  const monthBtn = e.target.closest('[data-month]');
  if (monthBtn) {
    if (monthBtn.dataset.month === state.month) return;
    state.month = monthBtn.dataset.month;
    render();
    main.querySelector(`[data-month="${state.month}"]`)?.focus();
    return;
  }

  // Column headers sort the transactions: first click largest/newest first,
  // a second click on the same header flips the direction.
  const sortBtn = e.target.closest('[data-sort]');
  if (sortBtn) {
    const [key, dir] = state.tx.sort.split('-');
    const next = sortBtn.dataset.sort;
    state.tx.sort = `${next}-${key === next && dir === 'desc' ? 'asc' : 'desc'}`;
    const select = document.getElementById('tx-sort');
    if (select) select.value = state.tx.sort;
    updateTx();
    document.querySelector(`[data-sort="${next}"]`)?.focus();
    return;
  }

  const resetBtn = e.target.closest('[data-reset]');
  if (resetBtn) {
    const form = resetBtn.dataset.reset;
    state.calc[form] = { ...V.CALC_DEFAULTS[form] };
    for (const input of document.querySelectorAll(`[data-calc="${form}"]`)) input.value = state.calc[form][input.name];
    refreshCalc(form);
  }
});

// --- Inputs -----------------------------------------------------------------

const readNumber = (input) => {
  const v = parseFloat(input.value);
  return Number.isFinite(v) && v >= 0 ? v : 0;
};

function updateTx() {
  const box = document.getElementById('tx-results');
  if (box) box.innerHTML = V.txResults(state);
}

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'tx-q') {
    state.tx.q = el.value;
    updateTx();
  } else if (el.id === 'whatif') {
    state.whatIf.pct = Number(el.value);
    el.setAttribute('aria-valuetext', `${state.whatIf.pct} percent`);
    document.getElementById('whatif-pct').textContent = `${state.whatIf.pct}%`;
    updateWhatIf();
  } else if (el.dataset.goalExtra) {
    const id = el.dataset.goalExtra;
    state.goalExtra[id] = readNumber(el);
    const goal = GOALS.find((g) => g.id === id);
    document.getElementById(`goal-result-${id}`).innerHTML = V.goalResult(goal, state.goalExtra[id]);
  } else if (el.dataset.calc) {
    state.calc[el.dataset.calc][el.name] = readNumber(el);
    refreshCalc(el.dataset.calc);
  }
});

function updateWhatIf() {
  const box = document.getElementById('whatif-result');
  if (box) box.innerHTML = V.whatIfResult(state);
}

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'whatif-cat') {
    state.whatIf.cat = el.value;
    updateWhatIf();
  } else if (el.id === 'tx-cat') {
    state.tx.cat = el.value;
    updateTx();
  } else if (el.id === 'tx-sort') {
    state.tx.sort = el.value;
    updateTx();
  }
});

// --- Resize: redraw charts at the new width ----------------------------------

let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(mountCharts, 120);
});

render();
