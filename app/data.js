// data.js — the Aoyama family's figures, typed in once.
// Every total shown anywhere on the site is computed from these records by the
// helpers at the bottom of this file, so the pages always agree with each other.

export const HOUSEHOLD = {
  name: 'Aoyama family',
  city: 'Yokohama',
  ward: 'Kohoku-ku',
  members: [
    { id: 'haruto', name: 'Haruto', role: 'Systems engineer, paid on the 25th' },
    { id: 'mika', name: 'Mika', role: 'Dental hygienist, paid on the 10th; translates on weekends' },
    { id: 'sora', name: 'Sora', role: 'Age 7, second grade at the local elementary school' },
  ],
};

/** The story's "today": the last Saturday of November 2026. */
export const TODAY = '2026-11-28';
export const CURRENT_MONTH = '2026-11';

export const PILLARS = [
  { id: 'needs', name: 'Needs', question: 'Could we live without it?', desc: 'Home, food, utilities, getting around, school and health.' },
  { id: 'wants', name: 'Wants', question: 'Did it make the month better?', desc: 'Eating out, new clothes, the gym — chosen, not required.' },
  { id: 'culture', name: 'Culture', question: 'Did it help us grow?', desc: 'Books, museums, lessons and shows.' },
  { id: 'extras', name: 'Extras', question: 'Could we have seen it coming?', desc: 'One-offs nobody planned: repairs, gifts, the dentist.' },
];

export const CATEGORIES = [
  { id: 'rent', name: 'Rent', pillar: 'needs', budget: 128000, fixed: true, note: '3LDK flat, 12 minutes from Hiyoshi station' },
  { id: 'groceries', name: 'Groceries', pillar: 'needs', budget: 72000, note: 'Weekly shop, co-op box, rice' },
  { id: 'utilities', name: 'Utilities & internet', pillar: 'needs', budget: 24000, note: 'Electricity, gas, water, fibre' },
  { id: 'transport', name: 'Transport & phones', pillar: 'needs', budget: 18000, note: 'Commuter passes are paid by employers' },
  { id: 'dining', name: 'Dining out', pillar: 'wants', budget: 30000, note: 'Restaurants, cafés, takeaway' },
  { id: 'child', name: 'Child & school', pillar: 'needs', budget: 35000, note: 'School lunch, after-school club, lessons' },
  { id: 'health', name: 'Health', pillar: 'needs', budget: 15000, note: 'Clinic, dentist, pharmacy' },
  { id: 'culture', name: 'Culture & fun', pillar: 'culture', budget: 20000, note: 'Books, outings, gym, streaming' },
  { id: 'clothing', name: 'Clothing', pillar: 'wants', budget: 20000, note: 'Mostly a growing seven-year-old' },
];

/** Recurring bills. `amount` is the usual figure; `approx` marks metered ones. */
export const BILLS = [
  { id: 'insurance', name: 'Education & life insurance', day: 1, amount: 12300, cat: 'child', freq: 'Monthly', method: 'Direct debit' },
  { id: 'gym', name: 'Gym membership (Haruto)', day: 3, amount: 7700, cat: 'culture', freq: 'Monthly', method: 'Card' },
  { id: 'internet', name: 'Fibre internet', day: 5, amount: 5280, cat: 'utilities', freq: 'Monthly', method: 'Card' },
  { id: 'lunch', name: 'School lunch fee', day: 8, amount: 4800, cat: 'child', freq: 'Monthly', method: 'Direct debit' },
  { id: 'electricity', name: 'Electricity', day: 12, amount: 9800, approx: true, cat: 'utilities', freq: 'Monthly', method: 'Direct debit' },
  { id: 'gas', name: 'Gas', day: 15, amount: 5460, approx: true, cat: 'utilities', freq: 'Monthly', method: 'Direct debit' },
  { id: 'streaming', name: 'Streaming service', day: 18, amount: 1480, cat: 'culture', freq: 'Monthly', method: 'Card' },
  { id: 'water', name: 'Water & sewerage', day: 20, amount: 4120, approx: true, cat: 'utilities', freq: 'Every other month', months: [2, 4, 6, 8, 10, 12], method: 'Direct debit' },
  { id: 'phones', name: 'Mobile phones (2 lines)', day: 26, amount: 8940, cat: 'transport', freq: 'Monthly', method: 'Card' },
  { id: 'rent', name: 'Rent', day: 27, amount: 128000, cat: 'rent', freq: 'Monthly', method: 'Bank transfer' },
];

export const PAYDAYS = [
  { day: 10, who: 'Mika' },
  { day: 25, who: 'Haruto' },
];

export const HOLIDAYS = {
  '2026-11-03': 'Culture Day',
  '2026-11-23': 'Labour Thanksgiving Day',
};

/** Savings goals as of 28 Nov 2026, after November's transfer. */
export const GOALS = [
  { id: 'car', name: 'Family car fund', target: 1200000, saved: 864000, monthly: 40000, note: 'Replacing the 2012 compact before its next shaken inspection.' },
  { id: 'hokkaido', name: 'Hokkaido trip', target: 300000, saved: 212500, monthly: 25000, note: 'Four nights in Furano and Sapporo, summer 2027.' },
  { id: 'emergency', name: 'Emergency fund', target: 1000000, saved: 430000, monthly: 60000, note: 'About three months of core needs, kept in a separate account.' },
  { id: 'washer', name: 'New washing machine', target: 120000, saved: 120000, monthly: 0, reached: '2026-09', note: 'Drum washer-dryer, to be bought in the December sales.' },
];

/** Where the monthly ¥150,000 savings transfer goes. */
export const SAVINGS_SPLIT = [
  { label: 'Emergency fund', goal: 'emergency', amount: 60000 },
  { label: 'Family car fund', goal: 'car', amount: 40000 },
  { label: 'Hokkaido trip', goal: 'hokkaido', amount: 25000 },
  { label: 'NISA index fund', goal: null, amount: 25000 },
];

// t(day, note, category, amount, who, extra) — extra may set a pillar
// different from the category's, or link the entry to a recurring bill.
function t(date, note, cat, amount, who, extra = {}) {
  return { date, note, cat, amount, who, ...extra };
}

export const MONTHS = [
  {
    id: '2026-09',
    label: 'September 2026',
    short: 'Sep',
    income: [
      { date: '2026-09-10', source: 'Salary — Mika', who: 'Mika', amount: 228000 },
      { date: '2026-09-25', source: 'Salary — Haruto', who: 'Haruto', amount: 302000 },
      { date: '2026-09-19', source: 'Translation job', who: 'Mika', amount: 11500 },
    ],
    savings: 150000,
    reflection: 'Second-term school costs and the Silver Week trip to Kamakura pushed two categories over. Worth it, but next year we start a school-kit pot in July.',
    tx: [
      t('2026-09-01', 'Education & life insurance', 'child', 12300, 'Joint', { bill: 'insurance' }),
      t('2026-09-03', 'Gym membership', 'culture', 7700, 'Haruto', { bill: 'gym', pillar: 'wants' }),
      t('2026-09-05', 'Fibre internet', 'utilities', 5280, 'Joint', { bill: 'internet' }),
      t('2026-09-08', 'School lunch fee', 'child', 4800, 'Joint', { bill: 'lunch' }),
      t('2026-09-10', 'After-school club', 'child', 6000, 'Joint'),
      t('2026-09-12', 'Electricity (late-summer air con)', 'utilities', 13420, 'Joint', { bill: 'electricity' }),
      t('2026-09-15', 'Gas', 'utilities', 3810, 'Joint', { bill: 'gas' }),
      t('2026-09-15', 'Groceries, 1–15 Sep (7 receipts)', 'groceries', 32410, 'Mika'),
      t('2026-09-16', 'Swimming lessons', 'child', 4400, 'Mika', { pillar: 'culture' }),
      t('2026-09-18', 'Streaming service', 'culture', 1480, 'Joint', { bill: 'streaming' }),
      t('2026-09-20', 'Second-term supplies & PE kit', 'child', 11100, 'Mika', { pillar: 'extras' }),
      t('2026-09-21', 'Silver Week day trip to Kamakura', 'culture', 13270, 'Joint'),
      t('2026-09-22', 'Train fares & Suica top-ups', 'transport', 7300, 'Joint'),
      t('2026-09-24', 'Clinic & pharmacy', 'health', 4920, 'Mika'),
      t('2026-09-26', 'Mobile phones (2 lines)', 'transport', 8940, 'Joint', { bill: 'phones' }),
      t('2026-09-27', 'Rent', 'rent', 128000, 'Joint', { bill: 'rent' }),
      t('2026-09-27', 'Trousers & T-shirts for Sora', 'clothing', 8640, 'Mika', { pillar: 'needs' }),
      t('2026-09-30', 'Groceries, 16–30 Sep (8 receipts)', 'groceries', 34370, 'Mika'),
      t('2026-09-30', 'Eating out, whole month (11 receipts)', 'dining', 28730, 'Joint'),
    ],
  },
  {
    id: '2026-10',
    label: 'October 2026',
    short: 'Oct',
    income: [
      { date: '2026-10-10', source: 'Salary — Mika', who: 'Mika', amount: 228000 },
      { date: '2026-10-25', source: 'Salary — Haruto', who: 'Haruto', amount: 302000 },
      { date: '2026-10-17', source: 'Translation job', who: 'Mika', amount: 6000 },
    ],
    savings: 150000,
    reflection: 'Dining out ran ¥3,460 over: Haruto’s birthday dinner was planned, the takeaway on tired weeknights was not. November target: two home-cooked Fridays.',
    tx: [
      t('2026-10-01', 'Education & life insurance', 'child', 12300, 'Joint', { bill: 'insurance' }),
      t('2026-10-03', 'Gym membership', 'culture', 7700, 'Haruto', { bill: 'gym', pillar: 'wants' }),
      t('2026-10-05', 'Fibre internet', 'utilities', 5280, 'Joint', { bill: 'internet' }),
      t('2026-10-08', 'School lunch fee', 'child', 4800, 'Joint', { bill: 'lunch' }),
      t('2026-10-10', 'After-school club', 'child', 6000, 'Joint'),
      t('2026-10-10', 'Haruto’s birthday dinner', 'dining', 12800, 'Mika'),
      t('2026-10-12', 'Electricity', 'utilities', 8940, 'Joint', { bill: 'electricity' }),
      t('2026-10-15', 'Gas', 'utilities', 4400, 'Joint', { bill: 'gas' }),
      t('2026-10-15', 'Groceries, 1–15 Oct (6 receipts)', 'groceries', 30940, 'Mika'),
      t('2026-10-17', 'Swimming lessons', 'child', 4400, 'Mika', { pillar: 'culture' }),
      t('2026-10-18', 'Streaming service', 'culture', 1480, 'Joint', { bill: 'streaming' }),
      t('2026-10-18', 'Train fares & Suica top-ups', 'transport', 5940, 'Joint'),
      t('2026-10-19', 'School shoes & socks for Sora', 'clothing', 4300, 'Mika', { pillar: 'needs' }),
      t('2026-10-20', 'Water & sewerage (2 months)', 'utilities', 4120, 'Joint', { bill: 'water' }),
      t('2026-10-22', 'Flu vaccinations, family of three', 'health', 9350, 'Joint'),
      t('2026-10-24', 'Sports day kit', 'child', 2300, 'Mika', { pillar: 'extras' }),
      t('2026-10-25', 'Autumn festival & zoo day', 'culture', 8460, 'Joint'),
      t('2026-10-26', 'Mobile phones (2 lines)', 'transport', 8940, 'Joint', { bill: 'phones' }),
      t('2026-10-27', 'Rent', 'rent', 128000, 'Joint', { bill: 'rent' }),
      t('2026-10-27', 'Autumn jacket (Mika)', 'clothing', 6900, 'Mika'),
      t('2026-10-31', 'Groceries, 16–31 Oct (7 receipts)', 'groceries', 32180, 'Mika'),
      t('2026-10-31', 'Eating out, rest of month (9 receipts)', 'dining', 20660, 'Joint'),
    ],
  },
  {
    id: '2026-11',
    label: 'November 2026',
    short: 'Nov',
    income: [
      { date: '2026-11-10', source: 'Salary — Mika', who: 'Mika', amount: 228000 },
      { date: '2026-11-16', source: 'Translation job', who: 'Mika', amount: 18000 },
      { date: '2026-11-25', source: 'Salary — Haruto', who: 'Haruto', amount: 302000 },
    ],
    savings: 150000,
    reflection: 'Week 4 review: two home-cooked Fridays done, dining out is ¥2,085 under budget with one weekend left. The dentist was the only surprise.',
    tx: [
      t('2026-11-01', 'Education & life insurance', 'child', 12300, 'Joint', { bill: 'insurance' }),
      t('2026-11-01', 'Ramen lunch after the park', 'dining', 3450, 'Haruto'),
      t('2026-11-02', 'Weekly shop — Gyomu Super', 'groceries', 9240, 'Mika'),
      t('2026-11-03', 'Gym membership', 'culture', 7700, 'Haruto', { bill: 'gym', pillar: 'wants' }),
      t('2026-11-03', 'Suica top-up', 'transport', 2000, 'Mika'),
      t('2026-11-04', 'Pharmacy — cold medicine', 'health', 1630, 'Mika'),
      t('2026-11-05', 'Fibre internet', 'utilities', 5280, 'Joint', { bill: 'internet' }),
      t('2026-11-05', 'Bakery & vegetable stand', 'groceries', 2180, 'Haruto'),
      t('2026-11-07', 'Conveyor-belt sushi, family', 'dining', 4620, 'Haruto'),
      t('2026-11-07', 'Winter coat for Sora', 'clothing', 7990, 'Mika', { pillar: 'needs' }),
      t('2026-11-08', 'School lunch fee', 'child', 4800, 'Joint', { bill: 'lunch' }),
      t('2026-11-08', 'Birthday present for cousin Rin', 'culture', 1400, 'Mika', { pillar: 'extras' }),
      t('2026-11-09', 'Weekly shop — Seiyu', 'groceries', 10460, 'Mika'),
      t('2026-11-10', 'After-school club', 'child', 6000, 'Joint'),
      t('2026-11-11', 'Coffee with friends', 'dining', 1980, 'Mika'),
      t('2026-11-12', 'Electricity', 'utilities', 9120, 'Joint', { bill: 'electricity' }),
      t('2026-11-13', 'Co-op delivery box', 'groceries', 7860, 'Joint'),
      t('2026-11-14', 'Bike puncture repair', 'transport', 1400, 'Haruto', { pillar: 'extras' }),
      t('2026-11-14', 'Team dinner, izakaya', 'dining', 5500, 'Haruto'),
      t('2026-11-14', 'Work shirts ×2', 'clothing', 5980, 'Haruto'),
      t('2026-11-15', 'Gas', 'utilities', 5460, 'Joint', { bill: 'gas' }),
      t('2026-11-15', 'Science museum, family tickets', 'culture', 2400, 'Joint'),
      t('2026-11-16', 'Weekly shop — Gyomu Super', 'groceries', 9870, 'Mika'),
      t('2026-11-17', 'Swimming lessons', 'child', 4400, 'Mika', { pillar: 'culture' }),
      t('2026-11-18', 'Dentist — filling', 'health', 3850, 'Haruto', { pillar: 'extras' }),
      t('2026-11-18', 'Streaming service', 'culture', 1480, 'Joint', { bill: 'streaming' }),
      t('2026-11-19', 'Rice, 10 kg', 'groceries', 4380, 'Haruto'),
      t('2026-11-19', 'Picture books', 'child', 1650, 'Haruto', { pillar: 'culture' }),
      t('2026-11-20', 'Takeaway pizza, movie night', 'dining', 3890, 'Joint'),
      t('2026-11-21', 'Bookshop — novel & magazine', 'culture', 1280, 'Mika'),
      t('2026-11-22', 'Family lunch, Minato Mirai', 'dining', 5340, 'Joint'),
      t('2026-11-22', 'Replacement umbrella', 'clothing', 1650, 'Haruto', { pillar: 'extras' }),
      t('2026-11-23', 'Weekly shop — Seiyu', 'groceries', 9150, 'Mika'),
      t('2026-11-24', 'Workbooks & school supplies', 'child', 2050, 'Mika'),
      t('2026-11-25', 'Vitamins & plasters', 'health', 1000, 'Mika'),
      t('2026-11-26', 'Mobile phones (2 lines)', 'transport', 8940, 'Joint', { bill: 'phones' }),
      t('2026-11-27', 'Rent', 'rent', 128000, 'Joint', { bill: 'rent' }),
      t('2026-11-27', 'Co-op delivery box', 'groceries', 5290, 'Joint'),
      t('2026-11-28', 'Weekend café brunch', 'dining', 3135, 'Mika'),
      t('2026-11-28', 'Knit sweater, end-of-season sale', 'clothing', 3280, 'Mika'),
    ],
  },
];

// ---------------------------------------------------------------------------
// Derived figures — computed, never typed twice.

export const sum = (xs, f = (x) => x) => xs.reduce((a, x) => a + f(x), 0);

export const categoryById = (id) => CATEGORIES.find((c) => c.id === id);
export const pillarById = (id) => PILLARS.find((p) => p.id === id);
export const monthById = (id) => MONTHS.find((m) => m.id === id) || MONTHS[MONTHS.length - 1];

/** The pillar a transaction counts toward: its own, else its category's. */
export const pillarOf = (tx) => tx.pillar || categoryById(tx.cat).pillar;

export const BUDGET_TOTAL = sum(CATEGORIES, (c) => c.budget);

/** One month, summed: income, spending by category and pillar, savings, what is left. */
export function summarize(monthId) {
  const month = monthById(monthId);
  const income = sum(month.income, (i) => i.amount);
  const spent = sum(month.tx, (x) => x.amount);
  const byCat = CATEGORIES.map((c) => {
    const txs = month.tx.filter((x) => x.cat === c.id);
    const value = sum(txs, (x) => x.amount);
    return { ...c, spent: value, count: txs.length, remaining: c.budget - value, ratio: value / c.budget };
  });
  const byPillar = PILLARS.map((p) => ({ ...p, value: sum(month.tx.filter((x) => pillarOf(x) === p.id), (x) => x.amount) }));
  const byWho = ['Haruto', 'Mika', 'Joint'].map((who) => ({ who, value: sum(month.tx.filter((x) => x.who === who), (x) => x.amount) }));
  const left = income - spent - month.savings;
  return {
    month,
    income,
    spent,
    byCat,
    byPillar,
    byWho,
    savings: month.savings,
    left,
    savingsRate: month.savings / income,
    budgetUsed: spent / BUDGET_TOTAL,
    isCurrent: month.id === CURRENT_MONTH,
  };
}

/** Average monthly spend of one category over every month on record. */
export function averageSpend(catId) {
  return sum(MONTHS, (m) => sum(m.tx.filter((x) => x.cat === catId), (x) => x.amount)) / MONTHS.length;
}

/** Whether a bill falls due in a given calendar month (1–12). */
export const billDueIn = (bill, monthNumber) => !bill.months || bill.months.includes(monthNumber);
