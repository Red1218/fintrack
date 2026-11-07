import type { Finance } from '../data/store';
import { todayISO } from '../data/seed';
import { monitorBudget, type BudgetStatus } from '../domain/budgetMonitor';
import { formatCurrency } from '../domain/money';
import { daysInMonth, monthlySeries } from '../domain/months';
import { EXPENSE_CATEGORIES, FIXED_CATEGORIES } from '../domain/types';

const LABEL: Record<BudgetStatus, string> = { ok: 'On track', warning: '80% alert', over: 'Over budget' };

export function Budgets({ finance }: { finance: Finance }) {
  const today = todayISO();
  const month = today.slice(0, 7);
  const elapsed = Number(today.slice(8, 10));
  const total = daysInMonth(month);

  return (
    <div className="card">
      <h2>Budgets · {month}</h2>
      <p className="formula">projected = spent ÷ {elapsed} days × {total} days · alerts at 80% and 100%</p>
      <div className="budgets">
        {EXPENSE_CATEGORIES.map((category) => {
          const limit = finance.budgets.find((b) => b.category === category)?.limit ?? 0;
          const [spent] = monthlySeries(finance.transactions, 'expense', [month], category);
          const m = monitorBudget(spent, limit, elapsed, total, FIXED_CATEGORIES.includes(category));
          const label = m.status === 'over' && !m.isOver ? 'Limit reached' : LABEL[m.status];
          return (
            <div key={category} className={`budget ${m.status}`}>
              <div className="row">
                <b>{category}</b>
                <span className={`badge ${m.status}`}>{label}</span>
              </div>
              <div className="bar" role="progressbar" aria-valuenow={m.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${category} budget used`}>
                <div style={{ width: `${Math.min(m.pct, 100)}%` }} />
              </div>
              <div className="row small">
                <span>{formatCurrency(spent, 'INR')} of {limit > 0 ? formatCurrency(limit, 'INR') : 'no limit'} · {m.pct}% used</span>
                <span className={m.projectedStatus === 'ok' ? '' : 'neg'}>
                  Projected {formatCurrency(m.projected, 'INR')}{m.projectedStatus === 'over' && m.status !== 'over' ? ' — heading over' : ''}
                </span>
              </div>
              <label className="small">
                Monthly limit (₹){' '}
                <input
                  type="number"
                  min="0"
                  step="100"
                  defaultValue={limit}
                  key={limit}
                  onBlur={(e) => {
                    const v = Number(e.target.value);
                    if (Number.isFinite(v) && v >= 0 && v !== limit) finance.setBudget(category, v);
                  }}
                />
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}
