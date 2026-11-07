import { monthOf } from './months';
import type { Transaction } from './types';

export interface CategoryShare {
  category: string;
  total: number;
  pct: number; // share of the month's total spend, 0–100
}

/**
 * Model 1 — category-wise spending.
 *   total_c = Σ amount of expenses in category c during the month
 *   share_c = total_c / Σ_c total_c × 100
 * Sorted largest first.
 */
export function categoryShares(txns: Transaction[], month: string): CategoryShare[] {
  const totals = new Map<string, number>();
  for (const t of txns) {
    if (t.type !== 'expense' || monthOf(t.date) !== month) continue;
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
  }
  const grand = [...totals.values()].reduce((s, v) => s + v, 0);
  return [...totals.entries()]
    .map(([category, total]) => ({ category, total, pct: grand > 0 ? (total / grand) * 100 : 0 }))
    .sort((a, b) => b.total - a.total);
}
