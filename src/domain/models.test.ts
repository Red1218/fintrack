import { categoryShares } from './categoryShare';
import { backtest, compareModels, exponentialSmoothing, linearFit, linearRegression, mae, movingAverage } from './forecast';
import { budgetStatus, monitorBudget, monitorMonth, projectMonthEnd } from './budgetMonitor';
import { averageRate, savingsByMonth, savingsTrend } from './savings';
import { addMonths, completeMonths, daysInMonth, monthlySeries, monthsBetween } from './months';
import type { Transaction } from './types';

const txn = (date: string, type: 'income' | 'expense', amount: number, category: string): Transaction =>
  ({ id: date + category + amount, date, type, amount, category, note: '' });

describe('months', () => {
  it('adds months across year boundaries', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });
  it('knows leap-year February', () => {
    expect(daysInMonth('2024-02')).toBe(29);
    expect(daysInMonth('2025-02')).toBe(28);
  });
  it('lists months inclusively and totals a series with zero-filled gaps', () => {
    const months = monthsBetween('2026-01', '2026-03');
    expect(months).toEqual(['2026-01', '2026-02', '2026-03']);
    const txns = [txn('2026-01-05', 'expense', 100, 'Food'), txn('2026-03-09', 'expense', 50, 'Rent'), txn('2026-03-10', 'income', 999, 'Salary')];
    expect(monthlySeries(txns, 'expense', months)).toEqual([100, 0, 50]);
    expect(monthlySeries(txns, 'expense', months, 'Food')).toEqual([100, 0, 0]);
  });
});

describe('categoryShares', () => {
  it('gives each category its total and % of the month, largest first, ignoring income and other months', () => {
    const txns = [
      txn('2026-05-01', 'expense', 300, 'Food'),
      txn('2026-05-02', 'expense', 700, 'Rent'),
      txn('2026-05-03', 'income', 5000, 'Salary'),
      txn('2026-04-30', 'expense', 999, 'Food'),
    ];
    expect(categoryShares(txns, '2026-05')).toEqual([
      { category: 'Rent', total: 700, pct: 70 },
      { category: 'Food', total: 300, pct: 30 },
    ]);
  });
  it('returns nothing for a month with no spending', () => {
    expect(categoryShares([], '2026-05')).toEqual([]);
  });
});

describe('forecast models', () => {
  it('moving average uses the last k months, or all when fewer', () => {
    expect(movingAverage([100, 200, 300, 400], 3)).toBe(300);
    expect(movingAverage([10, 20], 3)).toBe(15);
  });
  it('least squares recovers an exact line', () => {
    expect(linearFit([2, 4, 6])).toEqual({ a: 0, b: 2 });
    expect(linearRegression([2, 4, 6])).toBe(8);
  });
  it('least squares on noisy data (worked example: y = 1, 3, 2)', () => {
    // t̄ = 2, ȳ = 2, b = [(-1)(-1) + 0 + (1)(0)] / [1 + 0 + 1] = 0.5, a = 2 − 0.5·2 = 1
    expect(linearFit([1, 3, 2])).toEqual({ a: 1, b: 0.5 });
    expect(linearRegression([1, 3, 2])).toBe(3);
  });
  it('regression with one month is flat, and never predicts negative spend', () => {
    expect(linearRegression([5])).toBe(5);
    expect(linearRegression([30, 10])).toBe(0); // line gives −10
  });
  it('exponential smoothing', () => {
    expect(exponentialSmoothing([10, 20], 0.5)).toBe(15);
    expect(exponentialSmoothing([10, 20, 30], 0.5)).toBe(22.5);
    expect(exponentialSmoothing([10, 20, 30], 1)).toBe(30);
  });
  it('rejects an empty series', () => {
    expect(() => movingAverage([])).toThrow();
    expect(() => linearRegression([])).toThrow();
    expect(() => exponentialSmoothing([])).toThrow();
  });
  it('MAE averages absolute errors', () => {
    expect(mae([10, 20], [12, 17])).toBe(2.5);
    expect(() => mae([1], [1, 2])).toThrow();
  });
  it('backtest predicts each held-out month from earlier months only', () => {
    const y = [2, 4, 6, 8];
    expect(backtest(y, linearRegression)).toEqual({ actual: [6, 8], predicted: [6, 8], mae: 0 });
    expect(backtest(y, (s) => movingAverage(s, 3))).toEqual({ actual: [6, 8], predicted: [3, 4], mae: 3.5 });
    expect(() => backtest([1, 2], linearRegression)).toThrow();
  });
});

describe('compareModels and completeMonths', () => {
  it('picks the model with the lowest backtest MAE', () => {
    const { results, best } = compareModels([2, 4, 6, 8]);
    expect(results).toHaveLength(3);
    expect(best.name).toBe('Linear regression');
    expect(best.forecast).toBe(10);
  });
  it('uses only complete months, from the first transaction to last month', () => {
    const txns = [txn('2026-08-15', 'expense', 1, 'Food'), txn('2026-11-02', 'expense', 1, 'Food')];
    expect(completeMonths(txns, '2026-11')).toEqual(['2026-08', '2026-09', '2026-10']);
    expect(completeMonths([txn('2026-11-02', 'expense', 1, 'Food')], '2026-11')).toEqual([]);
  });
});

describe('budget monitoring', () => {
  it('monitors every category for the current month, treating rent as fixed', () => {
    const txns = [txn('2026-11-03', 'expense', 12000, 'Rent'), txn('2026-11-05', 'expense', 4000, 'Food'), txn('2026-10-05', 'expense', 999, 'Food')];
    const rows = monitorMonth(txns, [{ category: 'Rent', limit: 12000 }, { category: 'Food', limit: 9000 }], '2026-11-10');
    const rent = rows.find((r) => r.category === 'Rent')!;
    const food = rows.find((r) => r.category === 'Food')!;
    expect(rent.projected).toBe(12000);
    expect(food.spent).toBe(4000);
    expect(food.projected).toBe(12000); // 4000 / 10 days × 30
    expect(food.projectedStatus).toBe('over');
    expect(rows.find((r) => r.category === 'Health')!.limit).toBe(0);
  });

  it('projects month-end spend from the daily run rate', () => {
    expect(projectMonthEnd(3000, 10, 30)).toBe(9000);
    expect(projectMonthEnd(3000, 0, 30)).toBe(3000);
    expect(projectMonthEnd(3000, 31, 30)).toBe(3000);
  });
  it('alerts at 80% and 100%', () => {
    expect(budgetStatus(799, 1000)).toBe('ok');
    expect(budgetStatus(800, 1000)).toBe('warning');
    expect(budgetStatus(1000, 1000)).toBe('over');
    expect(budgetStatus(0, 0)).toBe('ok');
  });
  it('can be fine today but heading over', () => {
    const m = monitorBudget(5000, 10000, 10, 30);
    expect(m.pct).toBe(50);
    expect(m.status).toBe('ok');
    expect(m.projected).toBe(15000);
    expect(m.projectedStatus).toBe('over');
  });
  it('does not extrapolate a fixed monthly cost', () => {
    const rent = monitorBudget(12000, 12000, 8, 30, true);
    expect(rent.projected).toBe(12000);
    expect(rent.status).toBe('over'); // 100% reached
    expect(rent.isOver).toBe(false); // but not exceeded
  });
});

describe('savings analysis', () => {
  it('computes savings and rate, with no rate for a month without income', () => {
    expect(savingsByMonth(['2026-01', '2026-02'], [1000, 0], [800, 200])).toEqual([
      { month: '2026-01', income: 1000, expense: 800, savings: 200, rate: 20 },
      { month: '2026-02', income: 0, expense: 200, savings: -200, rate: null },
    ]);
  });
  it('trend is the least-squares slope of savings; average rate skips months without income', () => {
    const rows = savingsByMonth(['a', 'b', 'c'], [1000, 1000, 0], [900, 800, 0]);
    expect(savingsTrend(rows)).toBe(-50); // savings 100, 200, 0
    expect(averageRate(rows)).toBe(15);
    expect(savingsTrend(rows.slice(0, 1))).toBe(0);
  });
});
