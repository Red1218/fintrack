import { addMonths, daysInMonth, monthsBetween } from '../domain/months';
import type { Budget, Transaction } from '../domain/types';

export const todayISO = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Seeded PRNG (mulberry32) so the demo data is the same on every reset.
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DEFAULT_BUDGETS: Budget[] = [
  { category: 'Food', limit: 9000 },
  { category: 'Rent', limit: 12000 },
  { category: 'Transport', limit: 2500 },
  { category: 'Shopping', limit: 5000 },
  { category: 'Bills', limit: 2500 },
  { category: 'Entertainment', limit: 2000 },
  { category: 'Health', limit: 1500 },
];

/** Eight months of believable student/early-career data ending today. Food spend creeps up ~3% a month. */
export function demoTransactions(today = new Date()): Transaction[] {
  const rand = rng(42);
  const between = (lo: number, hi: number) => Math.round(lo + rand() * (hi - lo));
  const end = todayISO(today);
  const current = end.slice(0, 7);
  const out: Transaction[] = [];
  const add = (month: string, day: number, type: Transaction['type'], amount: number, category: string, note: string) => {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    if (date <= end) out.push({ id: `demo-${out.length}`, date, type, amount, category, note });
  };

  monthsBetween(addMonths(current, -7), current).forEach((month, i) => {
    const days = daysInMonth(month);
    add(month, 1, 'income', 45000, 'Salary', 'Monthly salary');
    if (rand() < 0.4) add(month, between(10, 25), 'income', between(4000, 9000), 'Freelance', 'Freelance project');
    add(month, 3, 'expense', 12000, 'Rent', 'House rent');
    add(month, 10, 'expense', between(1800, 2600), 'Bills', 'Electricity + phone');
    const foodGrowth = 1 + 0.03 * i;
    for (let d = 1; d <= days; d += 2) add(month, d, 'expense', Math.round(between(150, 450) * foodGrowth), 'Food', 'Groceries / meals');
    for (let d = 2; d <= days; d += 7) add(month, d, 'expense', between(300, 600), 'Transport', 'Metro / auto');
    for (let k = between(2, 3); k > 0; k--) add(month, between(5, days), 'expense', between(800, 2500), 'Shopping', 'Shopping');
    for (let k = 2; k > 0; k--) add(month, between(6, days), 'expense', between(300, 1100), 'Entertainment', 'Movies / outing');
    if (rand() < 0.35) add(month, between(1, days), 'expense', between(500, 2000), 'Health', 'Pharmacy / doctor');
  });
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
