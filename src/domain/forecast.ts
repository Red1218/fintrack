/**
 * Model 2 — expense prediction. Each model takes a series of monthly totals
 * y₁…yₙ (oldest first) and predicts yₙ₊₁.
 */

export interface ForecastModel {
  name: string;
  formula: string;
  predict: (y: number[]) => number;
}

function requireData(y: number[]) {
  if (y.length === 0) throw new Error('Need at least one month of data');
}

/** Simple moving average of the last k months: ŷ = (yₙ + … + yₙ₋ₖ₊₁) / k. */
export function movingAverage(y: number[], k = 3): number {
  requireData(y);
  const window = y.slice(-k);
  return window.reduce((s, v) => s + v, 0) / window.length;
}

/**
 * Ordinary least squares fit of y = a + b·t with t = 1…n:
 *   b = Σ(t − t̄)(y − ȳ) / Σ(t − t̄)²,  a = ȳ − b·t̄
 */
export function linearFit(y: number[]): { a: number; b: number } {
  requireData(y);
  const n = y.length;
  const tMean = (n + 1) / 2;
  const yMean = y.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let den = 0;
  y.forEach((v, i) => {
    const dt = i + 1 - tMean;
    num += dt * (v - yMean);
    den += dt * dt;
  });
  const b = den === 0 ? 0 : num / den; // one point: flat line through it
  return { a: yMean - b * tMean, b };
}

/** Regression forecast ŷₙ₊₁ = a + b·(n+1), floored at 0 because spend can't be negative. */
export function linearRegression(y: number[]): number {
  const { a, b } = linearFit(y);
  return Math.max(0, a + b * (y.length + 1));
}

/**
 * Simple exponential smoothing: S₁ = y₁, Sₜ = α·yₜ + (1 − α)·Sₜ₋₁, forecast ŷₙ₊₁ = Sₙ.
 * α near 1 trusts recent months; α near 0 trusts the long-run level.
 */
export function exponentialSmoothing(y: number[], alpha = 0.5): number {
  requireData(y);
  return y.slice(1).reduce((s, v) => alpha * v + (1 - alpha) * s, y[0]);
}

/** Mean absolute error: Σ|actual − predicted| / n. */
export function mae(actual: number[], predicted: number[]): number {
  if (actual.length === 0 || actual.length !== predicted.length) throw new Error('Need equal, non-empty series');
  return actual.reduce((s, a, i) => s + Math.abs(a - predicted[i]), 0) / actual.length;
}

export interface Backtest {
  actual: number[];
  predicted: number[];
  mae: number;
}

/**
 * Walk-forward test on the last `holdout` months: each held-out month is
 * predicted only from the months before it, then compared with what happened.
 */
export function backtest(y: number[], predict: (y: number[]) => number, holdout = 2): Backtest {
  if (y.length < holdout + 1) throw new Error(`Need at least ${holdout + 1} months to test`);
  const start = y.length - holdout;
  const actual = y.slice(start);
  const predicted = actual.map((_, i) => predict(y.slice(0, start + i)));
  return { actual, predicted, mae: mae(actual, predicted) };
}

export interface ModelResult extends ForecastModel {
  forecast: number;
  test: Backtest;
}

/** Runs every model on the series, backtests each one, and picks the lowest MAE (first wins a tie). */
export function compareModels(y: number[], holdout = 2): { results: ModelResult[]; best: ModelResult } {
  const results = MODELS.map((m) => ({ ...m, forecast: m.predict(y), test: backtest(y, m.predict, holdout) }));
  return { results, best: results.reduce((a, b) => (b.test.mae < a.test.mae ? b : a)) };
}

export const MODELS: ForecastModel[] = [
  { name: 'Moving average (3 months)', formula: 'ŷ = (yₙ + yₙ₋₁ + yₙ₋₂) / 3', predict: (y) => movingAverage(y, 3) },
  { name: 'Linear regression', formula: 'ŷ = a + b·(n+1), least squares', predict: linearRegression },
  { name: 'Exponential smoothing (α = 0.5)', formula: 'Sₜ = 0.5·yₜ + 0.5·Sₜ₋₁', predict: (y) => exponentialSmoothing(y, 0.5) },
];
