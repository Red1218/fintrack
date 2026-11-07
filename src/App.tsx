import { useEffect, useState } from 'react';
import { useFinance } from './data/store';
import { AddTransaction } from './screens/AddTransaction';
import { Budgets } from './screens/Budgets';
import { CategorySpending } from './screens/CategorySpending';
import { Dashboard } from './screens/Dashboard';
import { Insights } from './screens/Insights';
import { Transactions } from './screens/Transactions';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', Screen: Dashboard },
  { id: 'add', label: 'Add', Screen: AddTransaction },
  { id: 'list', label: 'Transactions', Screen: Transactions },
  { id: 'categories', label: 'Categories', Screen: CategorySpending },
  { id: 'budgets', label: 'Budgets', Screen: Budgets },
  { id: 'insights', label: 'Insights', Screen: Insights },
] as const;

type TabId = (typeof TABS)[number]['id'];
// The tab lives in the URL hash (#budgets etc.), so a refresh stays put and each screen has its own link.
const tabFromHash = (): TabId => TABS.find((t) => `#${t.id}` === location.hash)?.id ?? 'dashboard';

export default function App() {
  const finance = useFinance();
  const [tab, setTabState] = useState<TabId>(tabFromHash);
  const { Screen } = TABS.find((t) => t.id === tab)!;

  useEffect(() => {
    const onHash = () => setTabState(tabFromHash());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  const setTab = (id: TabId) => {
    location.hash = id;
  };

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
