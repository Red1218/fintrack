import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Finance } from '../data/store';
import { todayISO } from '../data/seed';
import { backtest, linearFit, MODELS } from '../domain/forecast';
import { formatCurrency } from '../domain/money';
import { addMonths, monthOf, monthlySeries, monthsBetween } from '../domain/months';
import { averageRate, savingsByMonth, savingsTrend } from '../domain/savings';
import { EXPENSE_CATEGORIES } from '../domain/types';

const inr = (v: number) => formatCurrency(v, 'INR');
const HOLDOUT = 2;

export function Insights({ finance }: { finance: Finance }) {
  const { transactions } = finance;
  const current = todayISO().slice(0, 7);
  const lastComplete = addMonths(current, -1);
  const first = transactions.reduce((min, t) => (monthOf(t.date) < min ? monthOf(t.date) : min), current);
  // Models train on complete months only; the running month would look artificially low.
  const months = first <= lastComplete ? monthsBetween(first, lastComplete) : [];

  if (months.length < HOLDOUT + 1) {
    return <div className="card"><h2>Insights</h2><p className="muted">Need at least {HOLDOUT + 1} complete months of data. Add more transactions or reset the demo data.</p></div>;
  }

  const expenses = monthlySeries(transactions, 'expense', months);
  const income = monthlySeries(transactions, 'income', months);
  const results = MODELS.map((m) => ({ ...m, forecast: m.predict(expenses), test: backtest(expenses, m.predict, HOLDOUT) }));
  const best = results.reduce((a, b) => (b.test.mae < a.test.mae ? b : a));
  const { a, b } = linearFit(expenses);

  const perCategory = EXPENSE_CATEGORIES.map((category) => {
    const y = monthlySeries(transactions, 'expense', months, category);
    return { category, forecasts: MODELS.map((m) => m.predict(y)) };
  });

  const savings = savingsByMonth(months, income, expenses);
  const trend = savingsTrend(savings);
  const avgRate = averageRate(savings);

  const expenseChart = [
    ...months.map((m, i) => ({ month: m, actual: expenses[i], trend: Math.round(a + b * (i + 1)) })),
    { month: current, forecast: Math.round(best.forecast), trend: Math.round(a + b * (months.length + 1)) },
  ];

  return (
    <>
      <div className="card">
        <h2>Expense forecast for {current}</h2>
        <p className="muted">Trained on {months.length} complete months ({months[0]} to {lastComplete}).</p>
        <div className="kpis">
          {results.map((r) => (
            <div key={r.name} className={`kpi ${r === best ? 'best' : ''}`}>
              <span className="small">{r.name}{r === best ? ' · most accurate' : ''}</span>
              <b>{inr(r.forecast)}</b>
              <span className="formula">{r.formula}</span>
            </div>
          ))}
        </div>
        <p className="formula">Regression line: ŷ = {a.toFixed(0)} + {b.toFixed(1)}·t (t = 1 is {months[0]})</p>
        <div className="chart">
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={expenseChart} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--grid)" />
              <XAxis dataKey="month" stroke="var(--muted)" fontSize={12} />
              <YAxis stroke="var(--muted)" fontSize={12} tickFormatter={(v: number) => `₹${v / 1000}k`} />
              <Tooltip formatter={(v: number) => inr(v)} />
              <Legend />
              <Bar dataKey="actual" name="Actual spend" fill="var(--accent)" isAnimationActive={false} />
              <Bar dataKey="forecast" name={`Forecast (${best.name})`} fill="var(--accent-2)" isAnimationActive={false} />
              <Line dataKey="trend" name="Regression trend" stroke="var(--warn)" dot={false} strokeDasharray="5 4" isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h2>Model accuracy (last {HOLDOUT} months held out)</h2>
        <p className="formula">MAE = Σ |actual − predicted| ÷ n. Each held-out month is predicted only from the months before it.</p>
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Model</th>{results[0].test.actual.map((_, i) => <th key={i} className="num">{months[months.length - HOLDOUT + i]} predicted</th>)}<th className="num">MAE</th></tr>
            </thead>
            <tbody>
              <tr className="muted"><td>Actual</td>{results[0].test.actual.map((v, i) => <td key={i} className="num">{inr(v)}</td>)}<td /></tr>
              {results.map((r) => (
                <tr key={r.name} className={r === best ? 'best' : ''}>
                  <td>{r.name}</td>
                  {r.test.predicted.map((v, i) => <td key={i} className="num">{inr(v)}</td>)}
                  <td className="num"><b>{inr(r.test.mae)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Forecast by category for {current}</h2>
        <div className="scroll">
          <table>
            <thead><tr><th>Category</th>{MODELS.map((m) => <th key={m.name} className="num">{m.name}</th>)}</tr></thead>
            <tbody>
              {perCategory.map((c) => (
                <tr key={c.category}><td>{c.category}</td>{c.forecasts.map((v, i) => <td key={i} className="num">{inr(v)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Savings pattern</h2>
        <p className="formula">savings = income − expenses · rate = savings ÷ income × 100</p>
        <p className="summary">
          Average savings rate <b>{avgRate === null ? '—' : `${avgRate.toFixed(1)}%`}</b> · Trend{' '}
          <b className={trend >= 0 ? 'pos' : 'neg'}>{formatCurrency(trend, 'INR', { sign: true })} per month</b>{' '}
          ({trend >= 0 ? 'savings are improving' : 'savings are shrinking'})
        </p>
        <div className="chart">
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={savings} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--grid)" />
              <XAxis dataKey="month" stroke="var(--muted)" fontSize={12} />
              <YAxis yAxisId="amt" stroke="var(--muted)" fontSize={12} tickFormatter={(v: number) => `₹${v / 1000}k`} />
              <YAxis yAxisId="pct" orientation="right" stroke="var(--muted)" fontSize={12} unit="%" />
              <Tooltip formatter={(v: number, name: string) => (name === 'Savings rate' ? `${v.toFixed(1)}%` : inr(v))} />
              <Legend />
              <Bar yAxisId="amt" dataKey="savings" name="Savings" fill="var(--pos)" isAnimationActive={false} />
              <Line yAxisId="pct" dataKey="rate" name="Savings rate" stroke="var(--accent-2)" isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="scroll">
          <table>
            <thead><tr><th>Month</th><th className="num">Income</th><th className="num">Expenses</th><th className="num">Savings</th><th className="num">Rate</th></tr></thead>
            <tbody>
              {savings.map((s) => (
                <tr key={s.month}>
                  <td>{s.month}</td>
                  <td className="num">{inr(s.income)}</td>
                  <td className="num">{inr(s.expense)}</td>
                  <td className={`num ${s.savings >= 0 ? 'pos' : 'neg'}`}>{inr(s.savings)}</td>
                  <td className="num">{s.rate === null ? '—' : `${s.rate.toFixed(1)}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
