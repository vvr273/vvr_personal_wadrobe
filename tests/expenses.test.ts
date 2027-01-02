import test from 'node:test';
import assert from 'node:assert/strict';
import { amountInput, averageSpending, compareThisMonth, countLabel, currentMonth, dailyTrend, filterExpenses, groupExpensesByDay, isExpense, localDay, money, parseAmount, rangeFor, spendingInsights, summarize, type Expense, type ExpenseFilters } from '../src/features/expenses/model.ts';
import { backupContents, parseBackup } from '../src/backup.ts';

process.env.TZ = 'Asia/Kolkata';
const make = (overrides: Partial<Expense> = {}): Expense => ({ id: 'expense:one', kind: 'expense', amountPaise: 1025, occurredAt: '2027-01-15T06:30:00.000Z', account: 'kotak', category: 'Food & Drinks', paidFor: 'Lunch', paymentApp: 'gpay', paidTo: '', place: '', notes: '', createdAt: '2027-01-15T06:30:00.000Z', updatedAt: '2027-01-15T06:30:00.000Z', ...overrides });
const filters: ExpenseFilters = { mode: 'month', month: '2027-01', from: '2027-01-01', to: '2027-01-31', account: 'all', category: 'all', paymentApp: 'all', search: '' };

test('INR conversion is exact and rejects zero, negatives, excess precision and unsafe values', () => {
  assert.equal(parseAmount('0.10') + parseAmount('0.20'), 30);
  assert.equal(parseAmount('.50'), 50); assert.equal(parseAmount('120.25'), 12025);
  assert.equal(parseAmount('001.01'), 101); assert.equal(amountInput(101), '1.01');
  for (const invalid of ['', '0', '0.00', '-1', '1.001', '1e3', 'Infinity', 'NaN', '1,000', '10000000000']) assert.throws(() => parseAmount(invalid), invalid);
  assert.equal(money(12025), '₹120.25');
});
test('month boundaries use the local calendar, including the final day', () => {
  const records = [make({ id: 'before', occurredAt: '2026-12-31T18:29:59Z' }), make({ id: 'first', occurredAt: '2026-12-31T18:30:00Z' }), make({ id: 'last', occurredAt: '2027-01-31T18:29:59Z' }), make({ id: 'after', occurredAt: '2027-01-31T18:30:00Z' })];
  assert.deepEqual(filterExpenses(records, filters).map(x => x.id), ['last', 'first']);
  assert.equal(localDay(new Date(records[1].occurredAt)), '2027-01-01');
  assert.equal(currentMonth(new Date(records[1].occurredAt)), '2027-01');
});
test('custom range is inclusive and combines account, category, and text filters', () => {
  const records = [make(), make({ id: 'two', account: 'savings' }), make({ id: 'three', category: 'Shopping' })];
  const custom = { ...filters, mode: 'custom' as const, from: '2027-01-15', to: '2027-01-15', account: 'kotak' as const, category: 'Food & Drinks' as const, search: 'lUnCh' };
  assert.deepEqual(filterExpenses(records, custom).map(x => x.id), ['expense:one']);
  assert.equal(rangeFor({ ...custom, from: '2027-02-01' }), null);
  assert.equal(rangeFor({ ...custom, from: '2027-02-30', to: '2027-03-01' }), null);
  assert.equal(rangeFor({ ...filters, month: '' }), null);
});
test('summary amounts and category percentages agree with filtered transactions', () => {
  const result = summarize([make({ amountPaise: 1000 }), make({ id: 'two', category: 'Groceries', amountPaise: 3000 })]);
  assert.equal(result.total, 4000); assert.equal(result.count, 2); assert.equal(result.largest, 3000);
  assert.deepEqual(result.categories.map(x => x.percent), [75, 25]);
  assert.equal(summarize([]).total, 0); assert.equal(summarize([]).largest, 0); assert.deepEqual(summarize([]).categories, []);
});
test('trend fills zero days, handles leap months and bounds long ranges without losing money', () => {
  const trend = dailyTrend([make()], filters); assert.equal(trend.length, 31); assert.equal(trend[0].amount, 0); assert.equal(trend[14].amount, 1025);
  assert.equal(dailyTrend([], { ...filters, month: '2028-02' }).length, 29);
  const long = dailyTrend([make()], { ...filters, mode: 'custom', from: '2020-01-01', to: '2030-01-01' });
  assert.ok(long.length <= 62); assert.equal(long.reduce((sum, x) => sum + x.amount, 0), 1025);
});
test('legacy and combined backups retain clothing records and integer paise', () => {
  const clothing = { id: 'shirt', kind: 'wishlist' as const, name: 'Oxford', photo: 'data:image/png;base64,example', notes: 'Keep me' };
  assert.deepEqual(parseBackup({ app: 'vvr-personal-app', records: [clothing] }), [clothing]);
  const records = [clothing, make()]; assert.deepEqual(parseBackup(JSON.parse(backupContents(records))), records);
  for (const invalid of [make({ amountPaise: 1.2 }), make({ account: 'invalid' as any }), make({ category: 'invalid' as any }), make({ occurredAt: 'not-a-date' })]) {
    assert.equal(isExpense(invalid), false); assert.throws(() => parseBackup({ records: [invalid] }));
  }
  assert.throws(() => parseBackup({ records: [make(), make()] }));
  assert.throws(() => parseBackup({ schemaVersion: 99, records: [] }));
});

test('daily average uses elapsed calendar days, includes zero-spend days, excludes future records', () => {
  const now = new Date('2027-01-16T12:00:00+05:30');
  const values = [make({ amountPaise: 16000 }), make({ id: 'future', occurredAt: '2027-01-30T10:00:00Z', amountPaise: 50000 })];
  assert.deepEqual(averageSpending(values, filters, now), { days: 16, totalPaise: 16000, averagePaise: 1000, through: '2027-01-16' });
  assert.equal(averageSpending([], filters, now).averagePaise, 0);
  assert.equal(averageSpending([], { ...filters, month: '2027-02' }, now).averagePaise, null);
  assert.equal(averageSpending([], { ...filters, month: '2026-12' }, now).days, 31);
  assert.equal(averageSpending([make({ amountPaise: 1 })], { ...filters, mode: 'custom', from: '2027-01-15', to: '2027-01-16' }, now).averagePaise, 1);
});
test('month comparison aligns elapsed days, crosses years, and respects the account filter', () => {
  const records = [make({ amountPaise: 30000 }), make({ id: 'previous', occurredAt: '2026-12-15T10:00:00Z', amountPaise: 20000 }), make({ id: 'later', occurredAt: '2026-12-17T10:00:00Z', amountPaise: 90000 }), make({ id: 'other', account: 'savings', amountPaise: 50000 })];
  const result = compareThisMonth(records, { ...filters, account: 'kotak' }, new Date('2027-01-16T12:00:00+05:30'));
  assert.equal(result.status, 'available'); assert.equal(result.days, 16); assert.equal(result.previousMonth, '2026-12');
  assert.equal(result.currentPaise, 30000); assert.equal(result.previousPaise, 20000); assert.equal(result.percentage, 50);
  assert.equal(compareThisMonth([], filters, new Date('2027-01-16')).status, 'missing-previous');
  assert.equal(compareThisMonth(records.filter(x => x.id === 'previous'), filters, new Date('2027-01-16')).status, 'missing-current');
  assert.equal(compareThisMonth(records, { ...filters, mode: 'custom' }, new Date('2027-01-16')).status, 'not-applicable');
  assert.equal(compareThisMonth(records, { ...filters, month: '2026-12' }, new Date('2027-01-16')).status, 'not-applicable');
});
test('month comparison caps both windows to the shorter month, including leap years', () => {
  assert.equal(compareThisMonth([], { ...filters, month: '2027-03' }, new Date('2027-03-31T12:00:00+05:30')).days, 28);
  assert.equal(compareThisMonth([], { ...filters, month: '2028-03' }, new Date('2028-03-31T12:00:00+05:30')).days, 29);
});
test('payment apps stay independent from account/category/search filters, including unset methods', () => {
  const records = [make(), make({ id: 'cash', paymentApp: 'cash' }), make({ id: 'unset', paymentApp: '' }), make({ id: 'savings', account: 'savings' })];
  assert.deepEqual(filterExpenses(records, { ...filters, paymentApp: 'cash' }).map(x => x.id), ['cash']);
  assert.deepEqual(filterExpenses(records, { ...filters, paymentApp: '' }).map(x => x.id), ['unset']);
  assert.deepEqual(filterExpenses(records, { ...filters, paymentApp: 'gpay', account: 'savings', category: 'Food & Drinks', search: 'Lunch' }).map(x => x.id), ['savings']);
});
test('date groups use local dates, order newest first, and retain group totals', () => {
  const groups = groupExpensesByDay([make(), make({ id: 'newday', occurredAt: '2027-01-15T18:30:00Z', amountPaise: 2000 }), make({ id: 'same', amountPaise: 300 })]);
  assert.deepEqual(groups.map(x => x.day), ['2027-01-16', '2027-01-15']);
  assert.equal(groups[0].totalPaise, 2000); assert.equal(groups[1].totalPaise, 1325);
});
test('category labels pluralize correctly and insights contain only recorded facts', () => {
  assert.equal(countLabel(0, 'category', 'categories'), '0 categories'); assert.equal(countLabel(1, 'category', 'categories'), '1 category'); assert.equal(countLabel(2, 'category', 'categories'), '2 categories');
  assert.deepEqual(spendingInsights([]), []);
  const insights = spendingInsights([make({ amountPaise: 10000 })]);
  assert.match(insights[0], /Food & Drinks.*100.0%.*₹100/); assert.match(insights[1], /15 Jan.*₹100/);
});
