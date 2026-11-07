export type TxnType = 'income' | 'expense';

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD, local calendar date
  type: TxnType;
  amount: number; // always positive; type gives the direction
  category: string;
  note: string;
}

export interface Budget {
  category: string;
  limit: number; // monthly limit
}

export const EXPENSE_CATEGORIES = ['Food', 'Rent', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health'];
// Paid once a month, so a daily run-rate projection doesn't apply.
export const FIXED_CATEGORIES = ['Rent', 'Bills'];
export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Other'];
