import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { Finance } from '../data/store';
import { todayISO } from '../data/seed';
import { categoryShares } from '../domain/categoryShare';
import { formatCurrency } from '../domain/money';

// Fixed colour per category so the same category looks the same every month.
const CATEGORY_COLORS: Record<string, string> = {
  Food: '#2a9d8f', Rent: '#264653', Transport: '#e9c46a', Shopping: '#f4a261', Bills: '#e76f51', Entertainment: '#8a5cf6', Health: '#3b82f6',
};
const colorOf = (c: string) => CATEGORY_COLORS[c] ?? '#888';

export function CategorySpending({ finance }: { finance: Finance }) {
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const shares = categoryShares(finance.transactions, month);
  const total = shares.reduce((s, c) => s + c.total, 0);

  return (
    <div className="card">
      <div className="row">
        <h2>Category-wise spending</h2>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month" />
      </div>
      <p className="formula">share<sub>c</sub> = total<sub>c</sub> ÷ Σ total × 100</p>
      {shares.length === 0 ? (
        <p className="muted">No spending this month.</p>
      ) : (
        <div className="split">
          <div className="chart" aria-label="Pie chart of spending by category">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={shares} dataKey="total" nameKey="category" innerRadius={55} outerRadius={100} isAnimationActive={false}>
                  {shares.map((s) => <Cell key={s.category} fill={colorOf(s.category)} />)}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v, 'INR')} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <table>
            <thead><tr><th>Category</th><th className="num">Total</th><th className="num">Share</th></tr></thead>
            <tbody>
              {shares.map((s) => (
                <tr key={s.category}>
                  <td><span className="dot" style={{ background: colorOf(s.category) }} />{s.category}</td>
                  <td className="num">{formatCurrency(s.total, 'INR')}</td>
                  <td className="num">{s.pct.toFixed(1)}%</td>
                </tr>
              ))}
              <tr className="total"><td>Total</td><td className="num">{formatCurrency(total, 'INR')}</td><td className="num">100%</td></tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
