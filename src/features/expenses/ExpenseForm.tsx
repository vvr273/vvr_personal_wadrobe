import { useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { ACCOUNTS, CATEGORIES, PAYMENT_APPS, amountInput, localDateTime, parseAmount, type Account, type Category, type Expense, type ExpensePreferences, type PaymentApp } from './model';

type Props = { expense?: Expense; preferences?: ExpensePreferences; onSave: (expense: Expense, preferences: ExpensePreferences) => Promise<void>; onCancel: () => void };
export default function ExpenseForm({ expense, preferences, onSave, onCancel }: Props) {
  const [amount, setAmount] = useState(expense ? amountInput(expense.amountPaise) : '');
  const [occurredAt, setOccurredAt] = useState(expense ? localDateTime(new Date(expense.occurredAt)) : localDateTime());
  const [account, setAccount] = useState<Account | ''>(expense?.account || preferences?.account || '');
  const [paymentApp, setPaymentApp] = useState<PaymentApp>(expense?.paymentApp ?? preferences?.paymentApp ?? '');
  const [category, setCategory] = useState<Category>(expense?.category || 'Uncategorized');
  const [paidFor, setPaidFor] = useState(expense?.paidFor || '');
  const [paidTo, setPaidTo] = useState(expense?.paidTo || '');
  const [place, setPlace] = useState(expense?.place || '');
  const [notes, setNotes] = useState(expense?.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  return <form className="expense-form" onSubmit={async event => {
    event.preventDefault(); if (pending.current) return;
    setError('');
    try {
      const amountPaise = parseAmount(amount);
      if (!account) throw new Error('Choose the account you paid from.');
      const date = new Date(occurredAt);
      if (Number.isNaN(date.getTime()) || localDateTime(date) !== occurredAt) throw new Error('Enter a valid date and time.');
      const now = new Date().toISOString();
      const record: Expense = { id: expense?.id || `expense:${crypto.randomUUID()}`, kind: 'expense', amountPaise, occurredAt: date.toISOString(), account, category, paymentApp, paidFor: paidFor.trim(), paidTo: paidTo.trim(), place: place.trim(), notes: notes.trim(), createdAt: expense?.createdAt || now, updatedAt: now };
      pending.current = true; setSaving(true);
      await onSave(record, { id: 'expense:preferences', kind: 'expense-preferences', account, paymentApp });
    } catch (error) { setError(error instanceof Error ? error.message : 'Could not save this expense. Your entries are still here. Please retry.'); }
    finally { pending.current = false; setSaving(false); }
  }}>
    <div className="expense-amount-card"><label htmlFor="expense-amount">Amount <span>INR</span></label><div><span>₹</span><input id="expense-amount" name="amount" type="text" inputMode="decimal" autoFocus required maxLength={32} onInvalid={() => setError('Enter an amount.')} autoComplete="off" placeholder="0.00" value={amount} onChange={event => setAmount(event.target.value)} aria-describedby={error ? 'expense-form-error' : undefined}/></div></div>
    <div className="expense-white-card expense-fields">
      <label htmlFor="expense-date">Date & time<input id="expense-date" type="datetime-local" required value={occurredAt} onChange={event => setOccurredAt(event.target.value)}/></label>
      <fieldset><legend>Paid from <span aria-label="required">*</span></legend><div className="expense-account-options">{ACCOUNTS.map(option => <button key={option.id} type="button" aria-pressed={account === option.id} className={account === option.id ? 'selected' : ''} onClick={() => setAccount(option.id)}><span aria-hidden="true" className={`account-emblem ${option.id}`}>{option.id === 'kotak' ? 'K' : 'S'}</span><span>{option.label}</span>{account === option.id && <Check size={17}/>}</button>)}</div></fieldset>
      <label htmlFor="expense-category">Category<select id="expense-category" value={category} onChange={event => setCategory(event.target.value as Category)}>{CATEGORIES.map(value => <option key={value}>{value}</option>)}</select></label>
    </div>
    <details className="expense-white-card expense-more"><summary>More details <ChevronDown size={18}/></summary><div className="expense-fields"><label htmlFor="expense-for">Paid for <small>Optional</small><input id="expense-for" placeholder="Lunch, groceries, fuel…" value={paidFor} maxLength={200} onChange={event => setPaidFor(event.target.value)}/></label>
      <fieldset><legend>Payment app <span className="expense-optional">Optional</span></legend><div className="expense-payment-options">{PAYMENT_APPS.map(option => <button type="button" key={option.id} className={paymentApp === option.id ? 'selected' : ''} aria-pressed={paymentApp === option.id} onClick={() => setPaymentApp(current => current === option.id ? '' : option.id)}>{option.label}</button>)}</div></fieldset>
      <label htmlFor="expense-to">Paid to<input id="expense-to" placeholder="Merchant or person" value={paidTo} maxLength={200} onChange={event => setPaidTo(event.target.value)}/></label>
      <label htmlFor="expense-place">Place<input id="expense-place" placeholder="Optional" value={place} maxLength={200} onChange={event => setPlace(event.target.value)}/></label>
      <label htmlFor="expense-notes">Notes<textarea id="expense-notes" rows={3} placeholder="Optional" value={notes} maxLength={2000} onChange={event => setNotes(event.target.value)}/></label>
    </div></details>
    {error && <p className="expense-error" id="expense-form-error" role="alert">{error}</p>}
    <div className="expense-form-actions"><button className="expense-secondary" type="button" onClick={onCancel} disabled={saving}>Cancel</button><button className="expense-primary" disabled={saving} type="submit"><Check size={18}/>{saving ? 'Saving…' : expense ? 'Save changes' : 'Save expense'}</button></div>
  </form>;
}
