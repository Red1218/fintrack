import { budgetProgress, type BudgetProgress } from './budget';

export type BudgetStatus = 'ok' | 'warning' | 'over';

export const WARNING_PCT = 80;
export const OVER_PCT = 100;

/** Run-rate projection: projected = spent ÷ days elapsed × days in month. */
export function projectMonthEnd(spent: number, daysElapsed: number, daysInMonth: number): number {
  if (daysElapsed <= 0) return spent;
  return (spent / Math.min(daysElapsed, daysInMonth)) * daysInMonth;
}

export function budgetStatus(spent: number, limit: number): BudgetStatus {
  if (limit <= 0) return spent > 0 ? 'over' : 'ok';
  const used = (spent / limit) * 100;
  return used >= OVER_PCT ? 'over' : used >= WARNING_PCT ? 'warning' : 'ok';
}

export interface BudgetMonitor extends BudgetProgress {
  projected: number;
  status: BudgetStatus;
  projectedStatus: BudgetStatus;
}

/**
 * Model 3 — budget monitoring: % used now, and where the month is heading at the current pace.
 * Fixed costs (paid once a month, e.g. rent) don't accrue daily, so their projection is what's already spent.
 */
export function monitorBudget(spent: number, limit: number, daysElapsed: number, daysInMonth: number, fixed = false): BudgetMonitor {
  const projected = fixed ? spent : projectMonthEnd(spent, daysElapsed, daysInMonth);
  return {
    ...budgetProgress(spent, limit),
    projected,
    status: budgetStatus(spent, limit),
    projectedStatus: budgetStatus(projected, limit),
  };
}
