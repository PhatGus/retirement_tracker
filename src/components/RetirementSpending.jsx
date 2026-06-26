/**
 * Simplified Retirement Spending View
 * Shows planned retirement spending vs projected capacity in one clear view
 */

import { useMemo } from 'react';
import { useGlobalPlan } from '../store/GlobalPlanContext.jsx';
import { OWNER_PROFILE } from '../data/accounts.js';
import { formatCurrency, formatPercent } from '../utils/formatters.js';
import {
  projectMilestonesWithBonus,
  calculateWithdrawal,
  SAFE_WITHDRAWAL_RATE
} from '../utils/finance.js';
import { accessibleWeightedReturnRate } from '../utils/paycheckPlan.js';
import { RETURN_RATE_OPTIONS } from '../data/spendingFreedomConfig.js';
import { getWeightedReturnRate, getEffectiveReturnRate } from '../utils/returnRateCalculator.js';
import SimpleExpenseEditor from './SimpleExpenseEditor.jsx';
import ReturnRateManager from './ReturnRateManager.jsx';

const RETIREMENT_AGE = OWNER_PROFILE.retirementAge;
const BIRTH_YEAR = new Date(OWNER_PROFILE.dob).getFullYear();
const CURRENT_AGE = new Date().getFullYear() - BIRTH_YEAR;

function CapacityIndicator({ capacity, need }) {
  const gap = capacity - need;
  const isDeficit = gap < 0;
  const percentage = (capacity / need) * 100;

  return (
    <div className="flex items-center gap-3">
      <div className="flex-1">
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${
              percentage >= 100 ? 'bg-emerald-500' :
              percentage >= 80 ? 'bg-amber-500' :
              'bg-red-500'
            }`}
            style={{ width: `${Math.min(100, percentage)}%` }}
          />
        </div>
      </div>
      <span className={`text-sm font-medium ${
        isDeficit ? 'text-red-600' : 'text-emerald-600'
      }`}>
        {isDeficit ? '−' : '+'}{formatCurrency(Math.abs(gap))}
      </span>
    </div>
  );
}

export default function RetirementSpending({ accounts }) {
  const { globalPlan, retirementAnnualExpenses } = useGlobalPlan();

  // Calculate return rate for projections based on strategy
  const actualReturnRate = useMemo(() => accessibleWeightedReturnRate(accounts), [accounts]);

  // Use custom return rates if configured
  const projectionReturnRate = useMemo(() => {
    const strategy = globalPlan.assumptions?.returnStrategy || 'fixed';

    if (strategy === 'custom' || strategy === 'glide') {
      return getWeightedReturnRate(accounts, globalPlan.assumptions);
    }

    // Fall back to the old return rate selection
    const returnRateOptions = {
      actual: {
        key: 'actual',
        label: `${(actualReturnRate * 100).toFixed(1)}% (actual)`,
        value: actualReturnRate
      },
      ...RETURN_RATE_OPTIONS,
    };
    return returnRateOptions[globalPlan.assumptions?.returnRateKey]?.value ?? actualReturnRate;
  }, [accounts, globalPlan.assumptions, actualReturnRate]);

  // Project accessible value at retirement
  const projectedAtRetirement = useMemo(() => {
    const projection = projectMilestonesWithBonus({
      accounts,
      monthlyInvested: globalPlan.contributions.monthlyInvested,
      bonusInvested: globalPlan.contributions.bonusInvested,
      bonusMonth: globalPlan.contributions.bonusMonth,
      redirectEndDate: globalPlan.contributions.redirectEndDate,
      returnRate: projectionReturnRate,
      asOfDate: new Date(),
      targetAges: [RETIREMENT_AGE],
      dob: OWNER_PROFILE.dob,
    });

    return projection[0];
  }, [accounts, globalPlan.contributions, projectionReturnRate]);

  const accessibleValue = projectedAtRetirement?.accessible ?? 0;
  const lockedValue = projectedAtRetirement?.locked ?? 0;
  const totalValue = projectedAtRetirement?.total ?? 0;
  const withdrawalCapacity = calculateWithdrawal(accessibleValue);

  // Generate spending plan based on expense categories
  const spendingPlan = useMemo(() => {
    const plan = [];
    const categories = globalPlan.expenseCategories || [];

    // Generate for ages 50-60
    for (let age = 50; age <= 60; age++) {
      const year = BIRTH_YEAR + age;
      const yearsFromRetirement = age - RETIREMENT_AGE;

      // Calculate total spending for this year
      let totalSpend = 0;
      let notes = [];

      categories.forEach(cat => {
        if (cat.startAge <= age && (!cat.endAge || cat.endAge >= age)) {
          // Apply inflation from retirement age
          const inflationYears = Math.max(0, yearsFromRetirement);
          const inflatedAmount = cat.annualAmount * Math.pow(1 + cat.inflationRate, inflationYears);
          totalSpend += inflatedAmount;

          // Add note for college expenses
          if (cat.category === 'education') {
            notes.push(cat.label);
          }
        }
      });

      // Generate note string
      let noteText = notes.length > 0 ? notes.join(', ') :
                     age === 60 ? 'Full account access unlocked' :
                     age >= 56 ? 'Post-college baseline' :
                     'Retirement spending';

      plan.push({
        age,
        year,
        spend: totalSpend,
        notes: noteText
      });
    }

    return plan;
  }, [globalPlan.expenseCategories]);

  // Calculate key metrics
  const peakSpend = Math.max(...spendingPlan.map(s => s.spend));
  const baselineSpend = spendingPlan[spendingPlan.length - 1].spend;
  const deficitYears = spendingPlan.filter(row => row.spend > withdrawalCapacity).length;

  // Calculate cumulative deficit
  const cumulativeDeficit = spendingPlan.reduce((sum, row) => {
    const deficit = Math.max(0, row.spend - withdrawalCapacity);
    return sum + deficit;
  }, 0);

  return (
    <div className="space-y-6">
      {/* Expense Editor */}
      <SimpleExpenseEditor />

      {/* Return Rate Manager */}
      <ReturnRateManager accounts={accounts} />

      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg p-6 border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500 mb-2">Projected at Age {RETIREMENT_AGE}</h3>
          <p className="text-2xl font-bold text-gray-900">{formatCurrency(accessibleValue)}</p>
          <p className="text-xs text-gray-500 mt-1">Accessible accounts only</p>
        </div>
        <div className="bg-white rounded-lg p-6 border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500 mb-2">Annual Capacity (4% Rule)</h3>
          <p className="text-2xl font-bold text-gray-900">{formatCurrency(withdrawalCapacity)}</p>
          <p className="text-xs text-gray-500 mt-1">Safe withdrawal rate</p>
        </div>
        <div className="bg-white rounded-lg p-6 border border-gray-200">
          <h3 className="text-sm font-medium text-gray-500 mb-2">Peak Annual Need</h3>
          <p className="text-2xl font-bold text-gray-900">{formatCurrency(peakSpend)}</p>
          <p className="text-xs text-gray-500 mt-1">Ages 52-53 (both kids in college)</p>
        </div>
      </div>

      {/* Coverage Analysis */}
      <div className="bg-white rounded-lg p-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Spending Coverage Analysis</h3>

        <div className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">Baseline Spending ({formatCurrency(baselineSpend)}/yr)</span>
              <span className="text-sm font-medium text-emerald-600">
                {formatPercent(withdrawalCapacity / baselineSpend - 1)} margin
              </span>
            </div>
            <CapacityIndicator capacity={withdrawalCapacity} need={baselineSpend} />
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">Peak College Years ({formatCurrency(peakSpend)}/yr)</span>
              <span className="text-sm font-medium text-red-600">
                {formatCurrency(peakSpend - withdrawalCapacity)} shortfall
              </span>
            </div>
            <CapacityIndicator capacity={withdrawalCapacity} need={peakSpend} />
          </div>
        </div>

        {deficitYears > 0 && (
          <div className="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-200">
            <p className="text-sm text-amber-800">
              <strong>{deficitYears} years</strong> with spending above 4% capacity
              ({formatCurrency(cumulativeDeficit)} total gap).
              Bridge strategy: Draw from brokerage principal → Roth contributions → 72(t) SEPP if needed.
            </p>
          </div>
        )}
      </div>

      {/* Year by Year Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Year-by-Year Retirement Spending</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wider">
                <th className="px-6 py-3 text-left">Age</th>
                <th className="px-6 py-3 text-left">Year</th>
                <th className="px-6 py-3 text-right">Annual Need</th>
                <th className="px-6 py-3 text-right">4% Capacity</th>
                <th className="px-6 py-3 text-right">Gap/Surplus</th>
                <th className="px-6 py-3 text-left">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {spendingPlan.map((row) => {
                const gap = withdrawalCapacity - row.spend;
                const isDeficit = gap < 0;

                return (
                  <tr key={row.year} className={isDeficit ? 'bg-red-50' : ''}>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {row.age}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {row.year}
                    </td>
                    <td className="px-6 py-4 text-sm text-right text-gray-900">
                      {formatCurrency(row.spend)}
                    </td>
                    <td className="px-6 py-4 text-sm text-right text-gray-500">
                      {formatCurrency(withdrawalCapacity)}
                    </td>
                    <td className={`px-6 py-4 text-sm text-right font-medium ${
                      isDeficit ? 'text-red-600' : 'text-emerald-600'
                    }`}>
                      {isDeficit ? '−' : '+'}{formatCurrency(Math.abs(gap))}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {row.notes}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 bg-gray-50 border-t border-gray-200">
          <p className="text-xs text-gray-500">
            Projections assume {formatPercent(projectionReturnRate)} annual return
            {globalPlan.assumptions?.returnStrategy === 'glide' && ' (glide path adjusted)'}
            {globalPlan.assumptions?.returnStrategy === 'custom' && ' (custom per account)'}
            {' '}and ${globalPlan.contributions.monthlyInvested.toLocaleString()}/mo +
            ${globalPlan.contributions.bonusInvested.toLocaleString()} annual bonus invested.
            {lockedValue > 0 && (
              <span className="ml-1">
                Additional {formatCurrency(lockedValue)} in locked accounts becomes accessible at 59.5.
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Bridge Strategy Detail */}
      <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Early Retirement Bridge (Ages 50-59.5)</h3>
        <div className="space-y-2 text-sm text-gray-700">
          <p>
            <strong>Priority withdrawal order during deficit years:</strong>
          </p>
          <ol className="ml-5 space-y-1 list-decimal">
            <li>Joint Brokerage (taxable) - primary source, no restrictions</li>
            <li>Roth IRA contribution basis - tax-free, penalty-free</li>
            <li>72(t) SEPP from Traditional IRA - if needed, locks payment schedule</li>
            <li>HSA for qualified medical expenses</li>
          </ol>
          <p className="mt-3 text-amber-700">
            <strong>Note:</strong> At age 59.5, all retirement accounts become accessible penalty-free,
            providing full flexibility and eliminating any capacity constraints.
          </p>
        </div>
      </div>
    </div>
  );
}