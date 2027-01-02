export const CATEGORIES = ['Food & Drinks', 'Groceries', 'Transport', 'Clothing', 'Shopping', 'Bills', 'Health', 'Entertainment', 'Travel', 'Other', 'Uncategorized'] as const;
export type Category = typeof CATEGORIES[number];
export const ACCOUNTS = [{ id: 'kotak', label: 'Kotak — Spending account', short: 'Kotak' }, { id: 'savings', label: 'Other account — Savings', short: 'Savings' }] as const;
export type Account = typeof ACCOUNTS[number]['id'];
export const PAYMENT_APPS = [{ id: 'gpay', label: 'GPay' }, { id: 'kotak-app', label: 'Kotak app' }, { id: 'other', label: 'Other' }, { id: 'cash', label: 'Cash' }] as const;
export type PaymentApp = typeof PAYMENT_APPS[number]['id'] | '';
export type Expense = {
  id: string; kind: 'expense'; amountPaise: number; occurredAt: string;
  account: Account; category: Category; paidFor: string; paymentApp: PaymentApp;
  paidTo: string; place: string; notes: string; createdAt: string; updatedAt: string;
};
export type ExpensePreferences = { id: 'expense:preferences'; kind: 'expense-preferences'; account: Account; paymentApp: PaymentApp };
export type ExpenseFilters = { month: string; mode: 'month' | 'custom'; from: string; to: string; account: Account | 'all'; category: Category | 'all'; paymentApp: PaymentApp | 'all'; search: string };
export const CATEGORY_COLOURS = ['#8b5cf6', '#4bbba3', '#edaa54', '#e17caa', '#689de3', '#a78bdb', '#e46f72', '#70becb', '#df9c60', '#9191b5', '#c3bed6'];

export function parseAmount(input: string): number {
  const value = input.trim();
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) throw new Error('Enter a positive amount with at most two decimal places.');
  const [whole, decimal = ''] = value.split('.');
  const paise = BigInt(whole || '0') * 100n + BigInt(decimal.padEnd(2, '0'));
  if (paise <= 0n || paise > 999_999_999_999n) throw new Error('Enter an amount between ₹0.01 and ₹9,99,99,99,999.99.');
  return Number(paise);
}
export function amountInput(paise: number) { return `${Math.floor(paise / 100)}.${String(paise % 100).padStart(2, '0')}`; }
export function money(paise: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(paise / 100); }
const pad = (n: number) => String(n).padStart(2, '0');
export function localDay(date: Date) { return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`; }
export function localDateTime(date = new Date()) { return `${localDay(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`; }
export function currentMonth(date = new Date()) { return localDay(date).slice(0, 7); }
export function validDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00`);
  return !Number.isNaN(date.getTime()) && localDay(date) === value;
}
export function rangeFor(filters: ExpenseFilters): { from: string; to: string } | null {
  if (filters.mode === 'custom') return validDay(filters.from) && validDay(filters.to) && filters.from <= filters.to ? { from: filters.from, to: filters.to } : null;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(filters.month)) return null;
  const [year, month] = filters.month.split('-').map(Number);
  return { from: `${filters.month}-01`, to: localDay(new Date(year, month, 0, 12)) };
}
export function filterExpenses(expenses: Expense[], filters: ExpenseFilters) {
  const range = rangeFor(filters);
  if (!range) return [];
  const query = filters.search.trim().toLocaleLowerCase();
  return expenses.filter(expense => {
    const day = localDay(new Date(expense.occurredAt));
    return day >= range.from && day <= range.to &&
      (filters.account === 'all' || expense.account === filters.account) &&
      (filters.category === 'all' || expense.category === filters.category) &&
      (filters.paymentApp === 'all' || expense.paymentApp === filters.paymentApp) &&
      (!query || [expense.paidFor, expense.paidTo, expense.place, expense.notes, expense.category].join(' ').toLocaleLowerCase().includes(query));
  }).sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
}
export function summarize(expenses: Expense[]) {
  const total = expenses.reduce((sum, expense) => sum + expense.amountPaise, 0);
  const largest = expenses.reduce((max, expense) => Math.max(max, expense.amountPaise), 0);
  const categories = CATEGORIES.map((category, index) => {
    const amount = expenses.filter(expense => expense.category === category).reduce((sum, expense) => sum + expense.amountPaise, 0);
    return { category, amount, percent: total ? amount / total * 100 : 0, colour: CATEGORY_COLOURS[index] };
  }).filter(item => item.amount > 0).sort((a, b) => b.amount - a.amount);
  const days = new Map<string, number>();
  expenses.forEach(expense => { const key = localDay(new Date(expense.occurredAt)); days.set(key, (days.get(key) || 0) + expense.amountPaise); });
  return { total, largest, count: expenses.length, categories, days };
}

export function countLabel(count: number, singular: string, plural = `${singular}s`) { return `${count} ${count === 1 ? singular : plural}`; }
function dayNumber(day: string) { const [year, month, date] = day.split('-').map(Number); return Date.UTC(year, month - 1, date) / 86400000; }
export function averageSpending(expenses: Expense[], filters: ExpenseFilters, now = new Date()) {
  const range = rangeFor(filters);
  const today = localDay(now);
  if (!range || range.from > today) return { days: 0, totalPaise: 0, averagePaise: null, through: null };
  const through = range.to < today ? range.to : today;
  const days = dayNumber(through) - dayNumber(range.from) + 1;
  const totalPaise = expenses.filter(expense => { const day = localDay(new Date(expense.occurredAt)); return day >= range.from && day <= through; }).reduce((sum, expense) => sum + expense.amountPaise, 0);
  // Only the displayed average is rounded; original transaction paise are untouched.
  const averagePaise = Number((BigInt(totalPaise) + BigInt(Math.floor(days / 2))) / BigInt(days));
  return { days, totalPaise, averagePaise, through };
}

export function compareThisMonth(expenses: Expense[], filters: ExpenseFilters, now = new Date()) {
  if (filters.mode !== 'month' || filters.month !== currentMonth(now)) return { status: 'not-applicable' as const };
  const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1, 12);
  const previousMonth = currentMonth(previous);
  const days = Math.min(now.getDate(), new Date(now.getFullYear(), now.getMonth(), 0).getDate());
  const scoped = { ...filters, mode: 'custom' as const };
  const thisPeriod = filterExpenses(expenses, { ...scoped, from: `${filters.month}-01`, to: `${filters.month}-${pad(days)}` });
  const previousPeriod = filterExpenses(expenses, { ...scoped, from: `${previousMonth}-01`, to: `${previousMonth}-${pad(days)}` });
  const currentPaise = summarize(thisPeriod).total;
  const previousPaise = summarize(previousPeriod).total;
  const status = !previousPeriod.length ? 'missing-previous' as const : !thisPeriod.length ? 'missing-current' as const : 'available' as const;
  return { status, days, currentPaise, previousPaise, previousMonth, differencePaise: currentPaise - previousPaise, percentage: status === 'available' ? (currentPaise - previousPaise) / previousPaise * 100 : null };
}

export function groupExpensesByDay(expenses: Expense[]) {
  const groups = new Map<string, Expense[]>();
  [...expenses].sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt)).forEach(expense => {
    const day = localDay(new Date(expense.occurredAt));
    groups.set(day, [...(groups.get(day) || []), expense]);
  });
  return [...groups].map(([day, items]) => ({ day, expenses: items, totalPaise: items.reduce((sum, expense) => sum + expense.amountPaise, 0) }));
}

export function spendingInsights(expenses: Expense[]) {
  const summary = summarize(expenses);
  if (!summary.count) return [];
  const top = summary.categories[0];
  const highestDay = [...summary.days].sort(([dayA, amountA], [dayB, amountB]) => amountB - amountA || dayA.localeCompare(dayB))[0];
  const date = new Date(`${highestDay[0]}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return [
    `${top.category} accounts for ${top.percent.toFixed(1)}% (${money(top.amount)}).`,
    `Highest recorded day: ${date} · ${money(highestDay[1])}.`,
  ];
}
export function dailyTrend(expenses: Expense[], filters: ExpenseFilters) {
  const range = rangeFor(filters);
  if (!range) return [];
  const days = summarize(expenses).days;
  // Weekly buckets for long custom ranges keep the chart readable and bounded.
  const start = new Date(`${range.from}T12:00:00`);
  const end = new Date(`${range.to}T12:00:00`);
  const length = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  const bucketSize = Math.max(1, Math.ceil(length / 62));
  const buckets: { day: string; amount: number }[] = [];
  for (const [day, amount] of [...days].sort(([a], [b]) => a.localeCompare(b))) {
    const offset = Math.round((new Date(`${day}T12:00:00`).getTime() - start.getTime()) / 86400000);
    const index = Math.floor(offset / bucketSize);
    const date = new Date(start); date.setDate(date.getDate() + index * bucketSize);
    const bucketDay = localDay(date);
    const existing = buckets.find(bucket => bucket.day === bucketDay);
    if (existing) existing.amount += amount;
    else buckets.push({ day: bucketDay, amount });
  }
  return Array.from({ length: Math.ceil(length / bucketSize) }, (_, index) => {
    const date = new Date(start); date.setDate(date.getDate() + index * bucketSize);
    const day = localDay(date);
    return { day, amount: buckets.find(bucket => bucket.day === day)?.amount || 0 };
  });
}
export function isExpense(value: unknown): value is Expense {
  if (!value || typeof value !== 'object') return false;
  const item = value as Expense;
  return typeof item.id === 'string' && item.kind === 'expense' && Number.isSafeInteger(item.amountPaise) && item.amountPaise > 0 && item.amountPaise <= 999_999_999_999 &&
    ACCOUNTS.some(account => account.id === item.account) && CATEGORIES.includes(item.category) &&
    ['', ...PAYMENT_APPS.map(app => app.id)].includes(item.paymentApp) &&
    ['occurredAt', 'createdAt', 'updatedAt'].every(key => typeof item[key as keyof Expense] === 'string' && !Number.isNaN(Date.parse(item[key as keyof Expense] as string))) &&
    ['paidFor', 'paidTo', 'place', 'notes'].every(key => typeof item[key as keyof Expense] === 'string');
}
