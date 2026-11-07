import type { Finance } from '../data/store';
import { todayISO } from '../data/seed';
import { monitorMonth, type CategoryBudget } from '../domain/budgetMonitor';
import { formatCurrency } from '../domain/money';
import { daysInMonth } from '../domain/months';

const statusLabel = (m: CategoryBudget) =>
  m.status === 'over' ? (m.isOver ? 'Over budget' : 'Limit reached') : m.status === 'warning' ? '80% alert' : 'On track';

/** Progress bar + numbers for one category; shared with the Dashboard's alert list. */
export function BudgetRow({ m }: { m: CategoryBudget }) {
  return (
    <>
      <div className="row">
        <b>{m.category}</b>
        <span className={`badge ${m.status}`}>{statusLabel(m)}</span>
      </div>
      <div className="bar" role="progressbar" aria-valuenow={m.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${m.category} budget used`}>
        <div style={{ width: `${Math.min(m.pct, 100)}%` }} />
      </div>
      <div className="row small">
        <span>{formatCurrency(m.spent, 'INR')} of {m.limit > 0 ? formatCurrency(m.limit, 'INR') : 'no limit'} · {m.pct}% used</span>
        <span className={m.projectedStatus === 'ok' ? '' : 'neg'}>
          Projected {formatCurrency(m.projected, 'INR')}{m.projectedStatus === 'over' && m.status !== 'over' ? ' — heading over' : ''}
        </span>
      </div>
    </>
  );
}

export function Budgets({ finance }: { finance: Finance }) {
  const today = todayISO();
  const month = today.slice(0, 7);

  return (
    <div className="card">
      <h2>Budgets · {month}</h2>
      <p className="formula">projected = spent ÷ {Number(today.slice(8, 10))} days × {daysInMonth(month)} days · alerts at 80% and 100%</p>
      <div className="budgets">
        {monitorMonth(finance.transactions, finance.budgets, today).map((m) => (
          <div key={m.category} className={`budget ${m.status}`}>
            <BudgetRow m={m} />
            <label className="small">
              Monthly limit (₹){' '}
              <input
                type="number"
                min="0"
                step="100"
                defaultValue={m.limit}
                key={m.limit}
                onBlur={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v >= 0 && v !== m.limit) finance.setBudget(m.category, v);
                }}
              />
            </label>
          </div>
        ))}
      </div>
    </div>
  );
}
