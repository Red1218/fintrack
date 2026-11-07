import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Finance } from '../data/store';
import { todayISO } from '../data/seed';
import { monitorMonth } from '../domain/budgetMonitor';
import { categoryShares } from '../domain/categoryShare';
import { compareModels } from '../domain/forecast';
import { formatCurrency } from '../domain/money';
import { addMonths, completeMonths, monthlySeries, monthsBetween } from '../domain/months';
import { BudgetRow } from './Budgets';

const inr = (v: number) => formatCurrency(v, 'INR');
const go = (tab: string) => () => (location.hash = tab);

export function Dashboard({ finance }: { finance: Finance }) {
  const { transactions, budgets } = finance;
  const today = todayISO();
  const current = today.slice(0, 7);

  const [income] = monthlySeries(transactions, 'income', [current]);
  const [expense] = monthlySeries(transactions, 'expense', [current]);
  const savings = income - expense;

  const alerts = monitorMonth(transactions, budgets, today).filter((m) => m.status !== 'ok' || m.projectedStatus !== 'ok');
  const top = categoryShares(transactions, current).slice(0, 3);

  const history = completeMonths(transactions, current);
  const forecast = history.length >= 3 ? compareModels(monthlySeries(transactions, 'expense', history)).best : null;

  const chartMonths = monthsBetween(addMonths(current, -5), current);
  const chartIncome = monthlySeries(transactions, 'income', chartMonths);
  const chartExpense = monthlySeries(transactions, 'expense', chartMonths);
  const chart = chartMonths.map((month, i) => ({ month: month === current ? `${month} (so far)` : month, income: chartIncome[i], expense: chartExpense[i] }));

  const recent = transactions.slice(0, 5); // store keeps them newest first

  return (
    <>
      <div className="kpis four">
        <div className="kpi"><span className="small muted">Income this month</span><b className="pos">{inr(income)}</b></div>
        <div className="kpi"><span className="small muted">Expenses this month</span><b className="neg">{inr(expense)}</b></div>
        <div className="kpi"><span className="small muted">Savings this month</span><b>{formatCurrency(savings, 'INR', { sign: true })}</b></div>
        <div className="kpi"><span className="small muted">Savings rate</span><b>{income > 0 ? `${((savings / income) * 100).toFixed(1)}%` : '—'}</b></div>
      </div>

      <div className="grid2">
        <div className="card">
          <div className="row"><h2>Budget alerts</h2><button className="link" onClick={go('budgets')}>All budgets →</button></div>
          {alerts.length === 0 ? (
            <p className="ok">All budgets on track.</p>
          ) : (
            <div className="alerts">
              {alerts.map((m) => <div key={m.category} className={`budget ${m.status}`}><BudgetRow m={m} /></div>)}
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card">
            <div className="row"><h2>Next month forecast</h2><button className="link" onClick={go('insights')}>Insights →</button></div>
            {forecast ? (
              <>
                <b className="big">{inr(forecast.forecast)}</b>
                <p className="small muted">{forecast.name} · most accurate, MAE {inr(forecast.test.mae)}</p>
              </>
            ) : (
              <p className="muted">Needs at least 3 complete months of data.</p>
            )}
          </div>
          <div className="card">
            <div className="row"><h2>Top categories</h2><button className="link" onClick={go('categories')}>Categories →</button></div>
            {top.length === 0 ? <p className="muted">No spending this month yet.</p> : (
              <table>
                <tbody>
                  {top.map((c) => (
                    <tr key={c.category}><td>{c.category}</td><td className="num">{inr(c.total)}</td><td className="num muted">{c.pct.toFixed(1)}%</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Income vs expenses · last 6 months</h2>
        <div className="chart">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chart} margin={{ left: 10, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--grid)" />
              <XAxis dataKey="month" stroke="var(--muted)" fontSize={12} />
              <YAxis stroke="var(--muted)" fontSize={12} tickFormatter={(v: number) => `₹${v / 1000}k`} />
              <Tooltip formatter={(v: number) => inr(v)} />
              <Legend />
              <Bar dataKey="income" name="Income" fill="var(--pos)" isAnimationActive={false} />
              <Bar dataKey="expense" name="Expenses" fill="var(--neg)" isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="row"><h2>Recent transactions</h2><button className="link" onClick={go('list')}>All transactions →</button></div>
        {recent.length === 0 ? <p className="muted">No transactions yet.</p> : (
          <div className="scroll">
            <table>
              <tbody>
                {recent.map((t) => (
                  <tr key={t.id}>
                    <td>{t.date}</td>
                    <td>{t.category}</td>
                    <td className="muted">{t.note}</td>
                    <td className={`num ${t.type === 'income' ? 'pos' : 'neg'}`}>{formatCurrency(t.type === 'income' ? t.amount : -t.amount, 'INR', { sign: true })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
