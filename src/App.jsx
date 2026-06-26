import { useState, useMemo } from 'react';
import Overview from './components/Overview.jsx';
import RetirementSpending from './components/RetirementSpending.jsx';
import Finances from './components/Finances.jsx';
import SpendingFreedom from './components/SpendingFreedom/index.jsx';
import { useGoogleSheets } from './hooks/useGoogleSheets.js';
import { useGlobalPlan } from './store/GlobalPlanContext.jsx';
import { OWNER_PROFILE } from './data/accounts.js';
import {
  projectMilestonesWithBonus,
  SAFE_WITHDRAWAL_RATE,
} from './utils/finance.js';
import { accessibleWeightedReturnRate } from './utils/paycheckPlan.js';
import { RETURN_RATE_OPTIONS } from './data/spendingFreedomConfig.js';

const BIRTH_YEAR = new Date(OWNER_PROFILE.dob).getFullYear();
const CURRENT_YEAR = new Date().getFullYear();
const SS_START_AGE = 70;

const TABS = [
  { id: 'overview', label: 'Overview', icon: '🏠' },
  { id: 'retirement-spending', label: 'Retirement Spending', icon: '💰' },
  { id: 'finances', label: 'Finances', icon: '📊' },
  { id: 'spending-freedom', label: 'Plan Assumptions', icon: '⚙️' },
];

function DataBanner({ isLoading, isUsingFallback, error, lastUpdated, onRefresh }) {
  if (isLoading) {
    return (
      <div className="text-xs text-gray-400 flex items-center gap-2">
        <span className="inline-block w-2 h-2 rounded-full bg-gray-300 animate-pulse" />
        Fetching live data…
      </div>
    );
  }
  if (isUsingFallback) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 flex items-center gap-2">
        <span>⚠</span>
        <span>
          <strong>Using April 2026 snapshot</strong>
          {error ? ` — ${error}` : ' — set VITE_GOOGLE_API_KEY in .env.local for live data'}
        </span>
      </div>
    );
  }
  return (
    <div className="text-xs text-emerald-700 flex items-center gap-2">
      <span className="inline-block w-2 h-2 rounded-full bg-emerald-400" />
      Live · Updated {lastUpdated?.toLocaleTimeString()}
      <button
        onClick={onRefresh}
        className="ml-1 text-emerald-600 underline underline-offset-2 hover:text-emerald-800"
      >
        Refresh
      </button>
    </div>
  );
}

function TabBar({ active, onChange }) {
  return (
    <div className="flex gap-1 border-b border-gray-200">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors flex items-center gap-2 ${
            active === tab.id
              ? 'bg-white border border-b-white border-gray-200 text-gray-900 -mb-px'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
          }`}
        >
          <span className="text-base">{tab.icon}</span>
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const { accounts, totalValue, isLoading, isUsingFallback, error, lastUpdated, refresh } =
    useGoogleSheets();

  const { globalPlan, retirementTarget } = useGlobalPlan();
  const [activeTab, setActiveTab] = useState('overview');

  const [scenario, setScenario] = useState({
    retirementAge: OWNER_PROFILE.retirementAge,
    withdrawalRate: SAFE_WITHDRAWAL_RATE,
    scottSS: 0,
    jenSS: 0,
  });

  // Calculate return rate for projections
  const actualReturnRate = useMemo(() => accessibleWeightedReturnRate(accounts), [accounts]);
  const returnRateOptions = useMemo(() => ({
    actual: {
      key: 'actual',
      label: `${(actualReturnRate * 100).toFixed(1)}% (actual)`,
      value: actualReturnRate
    },
    ...RETURN_RATE_OPTIONS,
  }), [actualReturnRate]);
  const projectionReturnRate = returnRateOptions[globalPlan.assumptions.returnRateKey]?.value ?? actualReturnRate;

  // Basic milestones for Overview
  const projectedAtRetirement = useMemo(() => {
    const projection = projectMilestonesWithBonus({
      accounts,
      monthlyInvested: globalPlan.contributions.monthlyInvested,
      bonusInvested: globalPlan.contributions.bonusInvested,
      bonusMonth: globalPlan.contributions.bonusMonth,
      redirectEndDate: globalPlan.contributions.redirectEndDate,
      returnRate: projectionReturnRate,
      asOfDate: new Date(),
      targetAges: [scenario.retirementAge, 60],
      dob: OWNER_PROFILE.dob,
    });

    return projection[0];
  }, [accounts, scenario.retirementAge, globalPlan.contributions, projectionReturnRate]);

  const projectedAccessibleAtRetirement = projectedAtRetirement?.accessible ?? 0;
  const projectedTotalAtRetirement = projectedAtRetirement?.total ?? 0;
  const projectedLockedAt60 = projectedAtRetirement?.locked ?? 0;

  return (
    <div className="min-h-screen bg-gray-50 max-w-6xl mx-auto">
      <header className="px-6 pt-6 pb-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Scott's Retirement Dashboard</h1>
          <p className="text-gray-500 mt-1">Target: Age 50 · 2039 · $4.65M</p>
        </div>
        <div className="mt-1 shrink-0">
          <DataBanner
            isLoading={isLoading}
            isUsingFallback={isUsingFallback}
            error={error}
            lastUpdated={lastUpdated}
            onRefresh={refresh}
          />
        </div>
      </header>

      <div className="px-6">
        <TabBar active={activeTab} onChange={setActiveTab} />
      </div>

      <main className="px-6 py-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <Overview
              totalValue={totalValue}
              scenario={scenario}
              projectedAtRetirement={projectedTotalAtRetirement}
              projectedAccessibleAtRetirement={projectedAccessibleAtRetirement}
              projectedLockedAt60={projectedLockedAt60}
              accessibleTarget={retirementTarget}
              onNavigateToSpendingFreedom={() => setActiveTab('spending-freedom')}
            />
          </div>
        )}

        {activeTab === 'retirement-spending' && (
          <RetirementSpending accounts={accounts} />
        )}

        {activeTab === 'finances' && (
          <Finances accounts={accounts} />
        )}

        {activeTab === 'spending-freedom' && (
          <SpendingFreedom accounts={accounts} />
        )}
      </main>
    </div>
  );
}
