# FinTrack — Mathematical Models

FinTrack uses four models. Each one is a plain function under `src/domain/`, separate from the UI, and covered by unit tests in `src/domain/models.test.ts`.

Notation: months are numbered t = 1, 2, …, n, oldest first. yₜ is the total spent in month t. ŷ is a predicted value.

---

## 1. Category-wise spending (`categoryShare.ts`)

For a chosen month, add up each category's expenses and find its share of the month's total:

```
total_c = Σ amount of expenses in category c
share_c = total_c / Σ_c total_c × 100
```

Income is ignored, and the shares always add up to 100%.

**Test example:** Food ₹300 and Rent ₹700 in the same month give Rent 70% and Food 30%. Expenses from other months and income in the same month are ignored.

---

## 2. Expense prediction (`forecast.ts`)

All three models predict next month's spend, ŷₙ₊₁, from the monthly totals y₁…yₙ. The app runs them on total spend and on each category separately. Only complete months are used, because the current month is still running and would look artificially low.

### 2a. Simple moving average (k = 3)

```
ŷₙ₊₁ = (yₙ + yₙ₋₁ + yₙ₋₂) / 3
```

This assumes next month will look like the recent average. It's stable, but slow to react to a trend.

### 2b. Linear regression (ordinary least squares)

Fit a straight line y = a + b·t that minimises Σ(yₜ − (a + b·t))². Setting the partial derivatives to zero gives:

```
t̄ = (n + 1) / 2          ȳ = Σ yₜ / n
b = Σ (t − t̄)(yₜ − ȳ) / Σ (t − t̄)²
a = ȳ − b·t̄
ŷₙ₊₁ = a + b·(n + 1)      (floored at 0, since spend can't be negative)
```

b is the trend: how many rupees spending grows or falls each month.

**Worked example** (also a unit test): y = 1, 3, 2

| t | y | t − t̄ | y − ȳ | (t − t̄)(y − ȳ) | (t − t̄)² |
|---|---|---|---|---|---|
| 1 | 1 | −1 | −1 | 1 | 1 |
| 2 | 3 | 0 | 1 | 0 | 0 |
| 3 | 2 | 1 | 0 | 0 | 1 |
| | | | | **Σ = 1** | **Σ = 2** |

b = 1 / 2 = 0.5, a = 2 − 0.5 × 2 = 1, so ŷ₄ = 1 + 0.5 × 4 = **3**.

### 2c. Simple exponential smoothing (α = 0.5)

```
S₁ = y₁
Sₜ = α·yₜ + (1 − α)·Sₜ₋₁
ŷₙ₊₁ = Sₙ
```

Every past month counts, but the weights fall away geometrically (α, α(1−α), α(1−α)², …), so recent months matter most. With α = 1 the forecast is just last month's value; with α close to 0 it hardly moves.

**Example** (unit test): y = 10, 20, 30 with α = 0.5 gives S = 10, 15, 22.5, so ŷ₄ = 22.5.

### 2d. Comparing the models: mean absolute error (MAE)

```
MAE = Σ |actualᵢ − predictedᵢ| / n
```

**Walk-forward test:** hold out the last 2 complete months. Predict each held-out month using only the months before it, the same way a real forecast would have been made at the time, then compare with what actually happened. The model with the lowest MAE is marked "most accurate" in the app.

**Example** (unit test): y = 2, 4, 6, 8, holding out the last two months.

| Model | Predicts 6 from [2, 4] | Predicts 8 from [2, 4, 6] | MAE |
|---|---|---|---|
| Linear regression | 6 | 8 | 0 |
| Moving average | 3 | 4 | (3 + 4) / 2 = 3.5 |

On a perfectly linear series, regression is exact and the moving average lags behind. That's the bias the MAE table exposes.

**Results on the demo data** (app run on 2026-11-08, trained on 2026-04 to 2026-10):

| Model | Sep predicted (actual ₹28,415) | Oct predicted (actual ₹28,951) | MAE |
|---|---|---|---|
| Moving average (3) | ₹25,998 | ₹26,612 | ₹2,378 |
| Linear regression | ₹25,709 | ₹27,443 | **₹2,107** |
| Exponential smoothing | ₹25,799 | ₹27,107 | ₹2,230 |

Fitted line: ŷ = 24,794 + 478.5·t, so spending rises about ₹479 a month (the demo data's food spend grows about 3% a month). Forecast for 2026-11: ₹28,622 by regression. The demo data is generated relative to today's date, so these figures change slightly when the app runs in another month.

---

## 3. Budget monitoring (`budgetMonitor.ts`)

```
% used     = spent / limit × 100
projected  = spent / days elapsed × days in month     (daily run rate)
status     = OK below 80%, Warning from 80%, Over from 100%
```

Status is checked twice: once on what's been spent so far, and once on the projection. A category can be fine today but "heading over" at its current pace.

**Refinement for fixed costs:** rent and bills are paid once a month and don't build up day by day. Applying the run rate to them is wrong: ₹12,000 of rent paid by day 8 of a 30-day month would project to ₹45,000. For these categories the projection is simply what's already been spent.

**Test examples:** ₹3,000 spent after 10 of 30 days projects to ₹9,000. ₹5,000 of a ₹10,000 budget after 10 days is 50% used ("OK"), but projects to ₹15,000 ("heading over").

---

## 4. Savings analysis (`savings.ts`)

```
savingsₜ = incomeₜ − expensesₜ
rateₜ    = savingsₜ / incomeₜ × 100        (undefined when incomeₜ = 0)
trend    = least-squares slope b of savingsₜ against t   (₹ per month)
```

The trend reuses the regression from 2b. A positive b means savings are improving. The average savings rate skips months with no income.

**Test example:** savings of 100, 200 and 0 have trend b = −50 a month. Rates of 10% and 20%, plus one month with no income, average to 15%.

---

## Testing

Run with `npm test`. There are 35 tests. Each formula above has at least one hand-computed case, plus edge cases:

- empty data is rejected
- a single month gives a flat regression line
- negative forecasts are floored at 0
- leap-year February has 29 days
- months roll over correctly at year boundaries
- a zero budget limit doesn't divide by zero
- exactly 80% and exactly 100% trigger their alerts

The budget-percentage and currency-formatting helpers come from the Finance Flow app, along with their original tests.

## Limitations (useful for the viva)

- **Short history:** with only about 8 months of data, any model is rough. MAE is measured on just 2 held-out months.
- **No seasonality:** none of the models captures festival months or annual fees. Seasonal methods such as Holt–Winters need 2+ years of data.
- **Fixed α:** α = 0.5 is chosen by hand. It could instead be tuned by minimising MAE.
- **Run-rate projection assumes steady spending,** which is why fixed costs are handled separately.
