# FinTrack — Mathematical Modelling and Personal Finance Management System

A small web app that tracks income and expenses, and uses explainable mathematical models to:

- calculate category-wise spending (totals and % share)
- predict next month's expenses (moving average, least-squares linear regression, exponential smoothing, compared by MAE)
- monitor budget limits (% used, run-rate month-end projection, 80% / 100% alerts)
- analyse savings patterns (savings, savings rate, least-squares trend)

All data stays in the browser (localStorage). There's no login or server. On first launch it loads 8 months of demo data so the models have something to work on. **Reset demo data** restores it.

## Run

```bash
npm install
npm run dev      # open the printed http://localhost URL
npm test         # unit tests for every model
npm run build    # production build in dist/
```

## Where things are

- `src/domain/` — the models (pure functions) and their tests
- `src/data/` — browser storage and demo data
- `src/screens/` — the six screens: Dashboard, Add, Transactions, Categories, Budgets, Insights
- `docs/MODELS.md` — formulas, worked examples and test results for the project report
