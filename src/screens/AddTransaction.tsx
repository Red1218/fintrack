import { useState, type FormEvent } from 'react';
import type { Finance } from '../data/store';
import { todayISO } from '../data/seed';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, type TxnType } from '../domain/types';

export function AddTransaction({ finance }: { finance: Finance }) {
  const [type, setType] = useState<TxnType>('expense');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) return setMessage({ ok: false, text: 'Enter an amount greater than 0.' });
    if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) return setMessage({ ok: false, text: 'Use at most 2 decimal places.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setMessage({ ok: false, text: 'Pick a valid date.' });
    finance.addTransaction({ type, amount: value, date, category, note: note.trim() });
    setAmount('');
    setNote('');
    setMessage({ ok: true, text: `Saved ${type} of ₹${value} in ${category}.` });
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>Add transaction</h2>
      <div className="segmented" role="radiogroup" aria-label="Type">
        {(['expense', 'income'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={type === t}
            className={type === t ? 'active' : ''}
            onClick={() => {
              setType(t);
              setCategory((t === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES)[0]);
            }}
          >
            {t === 'expense' ? 'Expense' : 'Income'}
          </button>
        ))}
      </div>
      <label>
        Amount (₹)
        <input type="number" inputMode="decimal" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
      </label>
      <label>
        Date
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
      </label>
      <label>
        Category
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label>
        Note
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="optional" />
      </label>
      <button className="primary" type="submit">Save</button>
      {message && <p className={message.ok ? 'ok' : 'error'} role="status">{message.text}</p>}
    </form>
  );
}
