import type { Transaction, TxnType } from './types';

// Months are 'YYYY-MM' strings: they sort and compare correctly as plain text.
export const monthOf = (date: string): string => date.slice(0, 7);

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/** Every month from `from` to `to`, inclusive. */
export function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let m = from; m <= to; m = addMonths(m, 1)) out.push(m);
  return out;
}

/** Complete months with data, from the first transaction's month to the month before `current`. */
export function completeMonths(txns: Transaction[], current: string): string[] {
  const first = txns.reduce((min, t) => (monthOf(t.date) < min ? monthOf(t.date) : min), current);
  const last = addMonths(current, -1);
  return first <= last ? monthsBetween(first, last) : [];
}

/** Total amount of one type per month (optionally one category), 0 for empty months. */
export function monthlySeries(txns: Transaction[], type: TxnType, months: string[], category?: string): number[] {
  const totals = new Map<string, number>(months.map((m) => [m, 0]));
  for (const t of txns) {
    if (t.type !== type || (category && t.category !== category)) continue;
    const m = monthOf(t.date);
    if (totals.has(m)) totals.set(m, totals.get(m)! + t.amount);
  }
  return months.map((m) => totals.get(m)!);
}
