import { linearFit } from './forecast';

export interface MonthSavings {
  month: string;
  income: number;
  expense: number;
  savings: number;
  rate: number | null; // % of income saved; null when there was no income
}

/**
 * Model 4 — savings analysis.
 *   savingsₜ = incomeₜ − expensesₜ
 *   rateₜ    = savingsₜ / incomeₜ × 100
 */
export function savingsByMonth(months: string[], income: number[], expense: number[]): MonthSavings[] {
  return months.map((month, i) => {
    const savings = income[i] - expense[i];
    return { month, income: income[i], expense: expense[i], savings, rate: income[i] > 0 ? (savings / income[i]) * 100 : null };
  });
}

/** Least-squares slope of savings over time: ₹ change per month. Positive = improving. */
export function savingsTrend(rows: MonthSavings[]): number {
  return rows.length < 2 ? 0 : linearFit(rows.map((r) => r.savings)).b;
}

export function averageRate(rows: MonthSavings[]): number | null {
  const rates = rows.map((r) => r.rate).filter((r): r is number => r !== null);
  return rates.length ? rates.reduce((s, v) => s + v, 0) / rates.length : null;
}
