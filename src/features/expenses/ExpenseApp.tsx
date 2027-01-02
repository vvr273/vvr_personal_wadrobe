import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BarChart3, CalendarRange, Check, ChevronLeft, ChevronRight, Download, List, Pencil, Plus, Search, Trash2, Wallet, X } from 'lucide-react';
import { allRecords, announceDataChange, deleteRecord, mergeRecords } from '../../storage';
import DataTools from '../../components/DataTools';
import ExpenseForm from './ExpenseForm';
import Dashboard, { ExpenseEmpty, GroupedExpenseRows } from './Dashboard';
import { ACCOUNTS, CATEGORIES, PAYMENT_APPS, currentMonth, filterExpenses, isExpense, localDay, money, rangeFor, type Category, type Expense, type ExpenseFilters, type ExpensePreferences } from './model';
import './expenses.css';

type View = 'overview' | 'add' | 'transactions';
export default function ExpenseApp({ onHome }: { onHome: () => void }) {
  const today = localDay(new Date());
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [preferences, setPreferences] = useState<ExpensePreferences>();
  const [view, setView] = useState<View>('overview');
  const [filters, setFilters] = useState<ExpenseFilters>({ mode: 'month', month: currentMonth(), from: `${currentMonth()}-01`, to: today, account: 'all', category: 'all', paymentApp: 'all', search: '' });
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState('');
  const [toast, setToast] = useState('');
  const [detail, setDetail] = useState<Expense>();
  const [editing, setEditing] = useState<Expense>();
  const [formKey, setFormKey] = useState(0);
  const [backups, setBackups] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [deleting, setDeleting] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const refresh = async () => {
    try {
      const records = await allRecords();
      const items = records.filter(record => record.kind === 'expense');
      if (!items.every(isExpense)) throw new Error('Some expense records could not be read. Export a backup before making changes.');
      setExpenses(items); setPreferences(records.find(record => record.kind === 'expense-preferences') as ExpensePreferences | undefined); setStorageError('');
    } catch (error) { setStorageError(error instanceof Error ? error.message : 'Could not open local storage. Please retry.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void refresh(); const reload = () => { void refresh(); }; window.addEventListener('vvr-data-changed', reload); return () => window.removeEventListener('vvr-data-changed', reload); }, []);
  useEffect(() => { const update = () => setOnline(navigator.onLine); addEventListener('online', update); addEventListener('offline', update); return () => { removeEventListener('online', update); removeEventListener('offline', update); }; }, []);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 2500); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => {
    if (!detail) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDetail(undefined);
      if (event.key !== 'Tab') return;
      const controls = [...document.querySelectorAll<HTMLButtonElement>('.expense-dialog button:not(:disabled)')];
      const first = controls[0]; const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    addEventListener('keydown', onKey);
    return () => { removeEventListener('keydown', onKey); previous?.focus(); };
  }, [detail]);
  const filtered = filterExpenses(expenses, filters);
  const range = rangeFor(filters);
  const chooseView = (next: View) => {
    if (next === 'add' && view !== 'add') { setEditing(undefined); setFormKey(key => key + 1); }
    if (next === 'overview') setFilters(current => ({ ...current, category: 'all', paymentApp: 'all', search: '' }));
    setView(next); setDetail(undefined);
    document.querySelector('.expense-content')?.scrollTo({ top: 0, behavior: 'instant' });
  };
  const moveMonth = (delta: number) => {
    const [year, month] = (filters.month || currentMonth()).split('-').map(Number);
    setFilters(current => ({ ...current, month: currentMonth(new Date(year, month - 1 + delta, 1, 12)), mode: 'month' }));
  };
  const drillDown = (category: Category) => { setFilters(current => ({ ...current, category, paymentApp: 'all', search: '' })); setView('transactions'); document.querySelector('.expense-content')?.scrollTo({ top: 0, behavior: 'instant' }); };
  const save = async (expense: Expense, nextPreferences: ExpensePreferences) => {
    try { await mergeRecords([expense, nextPreferences]); }
    catch { throw new Error('Could not save to this device. Your entries are still here. Please retry.'); }
    setExpenses(current => [expense, ...current.filter(item => item.id !== expense.id)]); setPreferences(nextPreferences);
    setFilters(current => ({ ...current, mode: 'month', month: currentMonth(new Date(expense.occurredAt)), account: 'all', category: 'all', paymentApp: 'all', search: '' }));
    announceDataChange(); setToast(editing ? 'Expense updated' : 'Expense saved'); setEditing(undefined); setFormKey(key => key + 1); setView('transactions');
  };
  return <div className="expense-app">
    <header className="expense-header"><button className="expense-icon-button" aria-label="Back to apps" onClick={onHome}><ArrowLeft size={21}/></button><span className="expense-header-mark"><Wallet size={21}/></span><div><strong>Expense Tracker</strong></div><button className="expense-icon-button expense-backup-button" aria-expanded={backups} aria-label="Backup and restore" onClick={() => setBackups(current => !current)}><Download size={20}/></button></header>
    <main className="expense-content">
      {backups && <section className="expense-white-card expense-backups"><div className="expense-section-heading"><h2>Backup & restore</h2><button onClick={() => setBackups(false)} aria-label="Close backup controls"><X size={18}/></button></div><p>Includes both apps. Import keeps other existing records.</p><DataTools/></section>}
      {storageError && <div className="expense-error expense-storage-error" role="alert">{storageError}<button onClick={() => { void refresh(); }}>Retry</button></div>}
      <div className="expense-page-heading"><h1 ref={heading} tabIndex={-1}>{view === 'overview' ? 'Overview' : view === 'transactions' ? 'Transactions' : editing ? 'Edit expense' : 'Add expense'}</h1><span className={`expense-local-status ${online ? '' : 'offline'}`}><span/>{online ? 'Saved locally' : 'Offline'}</span></div>
      {loading ? <div className="expense-white-card expense-loading" role="status">Opening expenses…</div> : <>
        {view !== 'add' && <section className="expense-filter-card" aria-label="Expense filters"><div className="expense-period-controls"><div className="expense-month-control"><button className="expense-icon-button" aria-label="Previous month" onClick={() => moveMonth(-1)}><ChevronLeft size={19}/></button><input aria-label="Month" type="month" value={filters.month} min="1900-01" max="2100-12" onChange={event => setFilters(current => ({ ...current, mode: 'month', month: event.target.value }))}/><button className="expense-icon-button" aria-label="Next month" onClick={() => moveMonth(1)}><ChevronRight size={19}/></button></div><button className="expense-icon-button expense-custom-toggle" aria-label="Custom range" title="Custom date range" aria-expanded={filters.mode === 'custom'} aria-controls="expense-custom-range" onClick={() => setFilters(current => ({ ...current, mode: current.mode === 'month' ? 'custom' : 'month' }))}><CalendarRange size={20}/></button></div>{filters.mode === 'custom' && <div className="expense-date-range" id="expense-custom-range"><label>From<input type="date" value={filters.from} onChange={event => setFilters(current => ({ ...current, from: event.target.value }))}/></label><label>To<input type="date" value={filters.to} onChange={event => setFilters(current => ({ ...current, to: event.target.value }))}/></label></div>}<div className="expense-account-filter" aria-label="Filter by account">{[{ id: 'all', short: 'All' }, ...ACCOUNTS].map(account => <button key={account.id} aria-pressed={filters.account === account.id} className={filters.account === account.id ? 'selected' : ''} onClick={() => setFilters(current => ({ ...current, account: account.id as ExpenseFilters['account'] }))}>{account.short}</button>)}</div>{!range && <p role="alert" className="expense-error">Choose a valid date range. The end date must be on or after the start date.</p>}</section>}
        {view === 'overview' && <Dashboard allExpenses={expenses} expenses={filtered} filters={filters} onCategory={drillDown} onSelect={setDetail} onTransactions={() => chooseView('transactions')} onAdd={() => chooseView('add')}/>}
        {view === 'add' && <ExpenseForm key={formKey} expense={editing} preferences={preferences} onSave={save} onCancel={() => chooseView('transactions')}/>}
        {view === 'transactions' && <section className="expense-white-card expense-transactions">{filters.category !== 'all' && <button className="expense-drilldown-back" onClick={() => chooseView('overview')}><ArrowLeft size={16}/> Back to overview</button>}<div className="expense-transaction-filters"><label className="expense-search"><Search size={18}/><input aria-label="Search expenses" type="search" value={filters.search} placeholder="Search expenses" onChange={event => setFilters(current => ({ ...current, search: event.target.value }))}/></label><label className="expense-category-filter"><span>Category</span><select aria-label="Filter by category" value={filters.category} onChange={event => setFilters(current => ({ ...current, category: event.target.value as ExpenseFilters['category'] }))}><option value="all">All categories</option>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></label><label className="expense-payment-filter"><span>Payment method</span><select aria-label="Filter by payment method" value={filters.paymentApp} onChange={event => setFilters(current => ({ ...current, paymentApp: event.target.value as ExpenseFilters['paymentApp'] }))}><option value="all">All methods</option>{PAYMENT_APPS.map(app => <option key={app.id} value={app.id}>{app.label}</option>)}<option value="">Not recorded</option></select></label></div><div className="expense-section-heading"><h2>{filtered.length} {filtered.length === 1 ? 'expense' : 'expenses'}</h2><span>{filters.category !== 'all' ? filters.category : 'Newest first'}</span></div>{filtered.length ? <GroupedExpenseRows expenses={filtered} onSelect={setDetail}/> : <ExpenseEmpty title={expenses.length ? 'No matching expenses' : 'No expenses yet'} text={expenses.length ? 'Try another date, account, category, payment method, or search.' : 'Add your first expense to get started.'} onAdd={() => chooseView('add')}/>}</section>}
      </>}
    </main>
    <nav className="expense-bottom-nav" aria-label="Expense Tracker navigation"><button aria-current={view === 'overview' ? 'page' : undefined} onClick={() => chooseView('overview')}><BarChart3 size={21}/><span>Overview</span></button><button className={view === 'add' ? 'current' : ''} aria-current={view === 'add' ? 'page' : undefined} onClick={() => chooseView('add')}><span className="expense-nav-add"><Plus size={23}/></span><span>Add Expense</span></button><button aria-current={view === 'transactions' ? 'page' : undefined} onClick={() => chooseView('transactions')}><List size={22}/><span>Transactions</span></button></nav>
    {toast && <div className="expense-toast" role="status"><Check size={17}/>{toast}</div>}
    {detail && <div className="expense-dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setDetail(undefined); }}><section role="dialog" aria-modal="true" aria-labelledby="expense-detail-title" className="expense-dialog"><div className="expense-section-heading"><h2 id="expense-detail-title">Expense details</h2><button autoFocus className="expense-icon-button" aria-label="Close details" onClick={() => setDetail(undefined)}><X size={20}/></button></div><strong className="expense-detail-amount">{money(detail.amountPaise)}</strong><p>{detail.paidFor || detail.category}</p><dl>{[['Date & time', new Date(detail.occurredAt).toLocaleString('en-IN')], ['Paid from', ACCOUNTS.find(account => account.id === detail.account)?.label], ['Category', detail.category], ['Payment app', PAYMENT_APPS.find(app => app.id === detail.paymentApp)?.label], ['Paid to', detail.paidTo], ['Place', detail.place], ['Notes', detail.notes]].filter(([, value]) => !!value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="expense-detail-actions"><button className="expense-secondary" disabled={deleting} onClick={() => { setEditing(detail); setDetail(undefined); setFormKey(key => key + 1); setView('add'); }}><Pencil size={17}/> Edit</button><button className="expense-delete" disabled={deleting} onClick={async () => {
      if (!confirm(`Delete this ${money(detail.amountPaise)} expense? This cannot be undone.`)) return;
      setDeleting(true);
      try { await deleteRecord(detail.id); setExpenses(current => current.filter(expense => expense.id !== detail.id)); setDetail(undefined); announceDataChange(); setToast('Expense deleted'); }
      catch { setStorageError('Could not delete the expense. Please retry.'); setDetail(undefined); }
      finally { setDeleting(false); }
    }}><Trash2 size={17}/> Delete</button></div></section></div>}
  </div>;
}
