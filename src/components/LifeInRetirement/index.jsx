/**
 * "Life in Retirement" tab — comprehensive retirement planning interface.
 * Combines expense planning, life events, portfolio projection, and legacy planning.
 *
 * Two views:
 * 1. My Retirement — Portfolio health, timeline, events, baseline spend
 * 2. Giving & Legacy — Giving budget, inheritance planning, milestone table
 */

import { useState, useMemo } from 'react';
import { useGlobalPlan } from '../../store/GlobalPlanContext.jsx';
import { OWNER_PROFILE } from '../../data/accounts.js';
import { projectRetirement } from '../../utils/retirementProjection.js';
import { RETURN_RATE_OPTIONS } from '../../data/spendingFreedomConfig.js';
import { projectMilestonesWithBonus, groupAccountsByTax } from '../../utils/finance.js';
import { accessibleWeightedReturnRate } from '../../utils/paycheckPlan.js';
import AskYourPlan from './AskYourPlan.jsx';
import SpendingSummaryStats from './SpendingSummaryStats.jsx';
import SpendingCapacityChart from './SpendingCapacityChart.jsx';
import SpendingTable from './SpendingTable.jsx';
import LifeEventsManager from './LifeEventsManager.jsx';
import CategoryEditor from './CategoryEditor.jsx';
import SpendingLevers from './SpendingLevers.jsx';
import GivingBudget from './GivingBudget.jsx';
import LegacyPlanning from './LegacyPlanning.jsx';

/**
 * @param {{
 *   accounts: Array<{type: string, value: number, returnRate: number}>,
 *   onNavigateToCashFlow?: () => void,
 * }} props
 */
export default function LifeInRetirement({ accounts, onNavigateToCashFlow }) {
  const [activeView, setActiveView] = useState('my-retirement');
  const { globalPlan, retirementAnnualExpenses, addLifeEvent, updateLifeEvent, removeLifeEvent } = useGlobalPlan();

  // Calculate return rate for projections - matches App.jsx logic
  const actualReturnRate = useMemo(() => accessibleWeightedReturnRate(accounts), [accounts]);
  const returnRateOptions = useMemo(() => ({
    actual: {
      key: 'actual',
      label: `${(actualReturnRate * 100).toFixed(1)}% (actual)`,
      value: actualReturnRate
    },
    ...RETURN_RATE_OPTIONS,
  }), [actualReturnRate]);
  const projectionReturnRate = returnRateOptions[globalPlan.assumptions?.returnRateKey]?.value ?? actualReturnRate;

  // Calculate projected balances at retirement age using same logic as Overview
  const { accessibleAtRetirement, restrictedAtRetirement, accessibleReturnRate, restrictedReturnRate } = useMemo(() => {
    const years = OWNER_PROFILE.retirementAge - (new Date().getFullYear() - new Date(OWNER_PROFILE.dob).getFullYear());

    const bonusParams = {
      monthlyInvested: globalPlan.contributions.monthlyInvested,
      bonusInvested: globalPlan.contributions.bonusInvested,
      bonusMonth: globalPlan.contributions.bonusMonth,
      redirectEndDate: globalPlan.contributions.redirectEndDate,
      returnRate: projectionReturnRate,
      asOfDate: new Date(),
      dob: OWNER_PROFILE.dob,
    };

    const groups = groupAccountsByTax(accounts, years, undefined, bonusParams);
    const taxable = groups.find((g) => g.key === 'taxable');
    const restricted = groups.filter((g) => g.key !== 'taxable');
    const restrictedTotal = restricted.reduce((s, g) => s + g.projectedValue, 0);
    const rRate = restrictedTotal > 0
      ? restricted.reduce((s, g) => s + (g.projectedValue / restrictedTotal) * g.weightedReturnRate, 0)
      : 0.10;

    return {
      accessibleAtRetirement: taxable?.projectedValue ?? 0,
      restrictedAtRetirement: restrictedTotal,
      accessibleReturnRate: taxable?.weightedReturnRate ?? projectionReturnRate,
      restrictedReturnRate: rRate || 0.10,
    };
  }, [accounts, globalPlan.contributions, projectionReturnRate]);

  // Get life events from global plan
  const events = globalPlan.lifeEvents || [];

  // Social Security inputs
  const ssAnnualIncome = OWNER_PROFILE.ssAnnualIncome || 0;
  const ssStartAge = OWNER_PROFILE.ssStartAge || 70;

  // Generate portfolio projection from age 50 to 90 using NEW spending model
  const projection = useMemo(() => {
    return projectRetirement({
      accessibleAtRetirement,
      restrictedAtRetirement,
      accessibleReturnRate,
      restrictedReturnRate,
      expenseCategories: globalPlan.expenseCategories,
      spendingGrowthRate: globalPlan.spendingGrowthRate,
      spendingCeilingPct: globalPlan.spendingCeilingPct,
      events,
      retirementAge: OWNER_PROFILE.retirementAge,
      endAge: 90,
      birthYear: new Date(OWNER_PROFILE.dob).getFullYear(),
      ssAnnualIncome,
      ssStartAge,
    });
  }, [
    accessibleAtRetirement,
    restrictedAtRetirement,
    accessibleReturnRate,
    restrictedReturnRate,
    globalPlan.expenseCategories,
    globalPlan.spendingGrowthRate,
    globalPlan.spendingCeilingPct,
    events,
    ssAnnualIncome,
    ssStartAge,
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-xl font-semibold text-gray-900">Life in Retirement</h2>
        <p className="text-sm text-gray-500 mt-1">
          Visualize your retirement journey from age 50 to 90, including life events and legacy planning.
        </p>
      </header>

      {/* View Toggle */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-1 inline-flex">
        <button
          onClick={() => setActiveView('my-retirement')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeView === 'my-retirement'
              ? 'bg-emerald-600 text-white'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          My Retirement
        </button>
        <button
          onClick={() => setActiveView('giving-legacy')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeView === 'giving-legacy'
              ? 'bg-emerald-600 text-white'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Giving & Legacy
        </button>
      </div>

      {/* Conditional Content */}
      {activeView === 'my-retirement' ? (
        <div className="space-y-6">
          {/* Ask Your Plan AI Chat */}
          <AskYourPlan
            projection={projection}
            accessibleAtRetirement={accessibleAtRetirement}
            restrictedAtRetirement={restrictedAtRetirement}
            onAddLifeEvent={addLifeEvent}
          />

          {/* Summary Stats */}
          <SpendingSummaryStats projection={projection} />

          {/* Spending Capacity Chart */}
          <SpendingCapacityChart projection={projection} />

          {/* Spending Levers */}
          <SpendingLevers />

          {/* Category Editor */}
          <CategoryEditor />

          {/* Life Events */}
          <LifeEventsManager
            events={events}
            onAdd={addLifeEvent}
            onUpdate={updateLifeEvent}
            onRemove={removeLifeEvent}
          />

          {/* Year-by-Year Spending Table */}
          <SpendingTable
            projection={projection}
            expenseCategories={globalPlan.expenseCategories}
            retirementAge={OWNER_PROFILE.retirementAge}
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Giving Budget */}
          <GivingBudget
            events={events}
            onAddGivingEvent={addLifeEvent}
            onRemoveEvent={removeLifeEvent}
          />

          {/* Legacy Planning (Inheritance + Table) */}
          <LegacyPlanning projection={projection} />
        </div>
      )}

    </div>
  );
}
