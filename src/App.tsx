import { useState } from 'react';
import { useFinance } from './data/store';
import { AddTransaction } from './screens/AddTransaction';
import { Budgets } from './screens/Budgets';
import { CategorySpending } from './screens/CategorySpending';
import { Insights } from './screens/Insights';
import { Transactions } from './screens/Transactions';

const TABS = [
  { id: 'add', label: 'Add', Screen: AddTransaction },
  { id: 'list', label: 'Transactions', Screen: Transactions },
  { id: 'categories', label: 'Categories', Screen: CategorySpending },
  { id: 'budgets', label: 'Budgets', Screen: Budgets },
  { id: 'insights', label: 'Insights', Screen: Insights },
] as const;

export default function App() {
  const finance = useFinance();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('insights');
  const { Screen } = TABS.find((t) => t.id === tab)!;

  return (
    <div className="app">
      <header>
        <h1>FinTrack</h1>
        <span className="muted small">Mathematical Modelling and Personal Finance Management</span>
        <button className="link" onClick={() => confirm('Replace all data with the demo data?') && finance.resetDemo()}>Reset demo data</button>
      </header>
      <nav aria-label="Screens">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
      <main><Screen finance={finance} /></main>
    </div>
  );
}
