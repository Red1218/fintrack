import { useEffect, useState } from 'react';
import type { Budget, Transaction } from '../domain/types';
import { DEFAULT_BUDGETS, demoTransactions } from './seed';

const KEY = 'fintrack:v1';

interface Data {
  transactions: Transaction[];
  budgets: Budget[];
}

const demo = (): Data => ({ transactions: demoTransactions(), budgets: DEFAULT_BUDGETS });

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Data;
      if (Array.isArray(parsed.transactions) && Array.isArray(parsed.budgets)) return parsed;
    }
  } catch {
    // unreadable or blocked storage: fall back to demo data
  }
  return demo();
}

/** All app data lives in this one hook and is saved to the browser's localStorage on every change. */
export function useFinance() {
  const [data, setData] = useState<Data>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      // storage full or blocked: keep working in memory
    }
  }, [data]);

  return {
    ...data,
    addTransaction: (t: Omit<Transaction, 'id'>) =>
      setData((d) => ({
        ...d,
        transactions: [{ ...t, id: crypto.randomUUID() }, ...d.transactions].sort((a, b) => b.date.localeCompare(a.date)),
      })),
    deleteTransaction: (id: string) => setData((d) => ({ ...d, transactions: d.transactions.filter((t) => t.id !== id) })),
    setBudget: (category: string, limit: number) =>
      setData((d) => ({ ...d, budgets: [...d.budgets.filter((b) => b.category !== category), { category, limit }] })),
    resetDemo: () => setData(demo()),
  };
}

export type Finance = ReturnType<typeof useFinance>;
