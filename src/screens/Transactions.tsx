import { useState } from 'react';
import type { Finance } from '../data/store';
import { todayISO } from '../data/seed';
import { formatCurrency } from '../domain/money';
import { monthOf } from '../domain/months';

export function Transactions({ finance }: { finance: Finance }) {
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const rows = finance.transactions.filter((t) => monthOf(t.date) === month);
  const income = rows.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = rows.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  return (
    <div className="card">
      <div className="row">
        <h2>Transactions</h2>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month" />
      </div>
      <p className="summary">
        Income <b className="pos">{formatCurrency(income, 'INR')}</b> · Expenses <b className="neg">{formatCurrency(expense, 'INR')}</b> · Net{' '}
        <b>{formatCurrency(income - expense, 'INR', { sign: true })}</b>
      </p>
      {rows.length === 0 ? (
        <p className="muted">No transactions this month.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead><tr><th>Date</th><th>Category</th><th>Note</th><th className="num">Amount</th><th /></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td>{t.date}</td>
                  <td>{t.category}</td>
                  <td className="muted">{t.note}</td>
                  <td className={`num ${t.type === 'income' ? 'pos' : 'neg'}`}>
                    {formatCurrency(t.type === 'income' ? t.amount : -t.amount, 'INR', { sign: true })}
                  </td>
                  <td>
                    <button className="link" onClick={() => confirm('Delete this transaction?') && finance.deleteTransaction(t.id)} aria-label={`Delete ${t.category} ${t.amount}`}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
