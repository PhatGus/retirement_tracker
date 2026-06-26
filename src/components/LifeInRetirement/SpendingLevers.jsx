/**
 * SpendingLevers — controls for spending growth rate and ceiling percentage.
 * Part of the new spending model: dynamic spending ceiling and lifestyle growth.
 */

import { useGlobalPlan } from '../../store/GlobalPlanContext.jsx';

export default function SpendingLevers() {
  const { globalPlan, updateSpendingLevers } = useGlobalPlan();

  const spendingGrowthRate = globalPlan.spendingGrowthRate ?? 0.02;
  const spendingCeilingPct = globalPlan.spendingCeilingPct ?? 0.04;

  const handleGrowthRateChange = (e) => {
    const value = parseFloat(e.target.value) / 100;
    updateSpendingLevers({ spendingGrowthRate: value });
  };

  const handleCeilingPctChange = (e) => {
    const value = parseFloat(e.target.value) / 100;
    updateSpendingLevers({ spendingCeilingPct: value });
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Spending Dynamics</h3>
        <p className="text-sm text-gray-500 mt-1">
          Control how your spending evolves over time and set your portfolio ceiling.
        </p>
      </div>

      {/* Levers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Annual Spending Growth Rate */}
        <div className="space-y-3">
          <label className="block">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Annual Spending Growth</span>
              <span className="text-sm text-gray-500">Lifestyle creep</span>
            </div>
            <div className="relative">
              <input
                type="number"
                value={(spendingGrowthRate * 100).toFixed(2)}
                onChange={handleGrowthRateChange}
                className="w-full px-4 py-2 pr-12 text-lg font-semibold text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                step="0.1"
                min="0"
                max="10"
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                <span className="text-lg font-semibold text-gray-400">%</span>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Annual rate at which your lifestyle expenses grow on top of category-specific inflation.
            </p>
          </label>
        </div>

        {/* Spending Ceiling Percentage */}
        <div className="space-y-3">
          <label className="block">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Spending Ceiling</span>
              <span className="text-sm text-gray-500">% of portfolio</span>
            </div>
            <div className="relative">
              <input
                type="number"
                value={(spendingCeilingPct * 100).toFixed(2)}
                onChange={handleCeilingPctChange}
                className="w-full px-4 py-2 pr-12 text-lg font-semibold text-gray-900 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                step="0.1"
                min="0"
                max="10"
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                <span className="text-lg font-semibold text-gray-400">%</span>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Maximum you'll withdraw each year as a percentage of your portfolio value. 4% is the Trinity Study safe withdrawal rate.
            </p>
          </label>
        </div>
      </div>

      {/* Info Box */}
      <div className="mt-6 p-4 bg-blue-50 border border-blue-100 rounded-lg">
        <div className="flex items-start space-x-3">
          <svg className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="flex-1">
            <p className="text-sm text-blue-900 font-medium">How it works</p>
            <p className="text-xs text-blue-700 mt-1">
              Your <strong>spending floor</strong> (sum of all active categories) inflates by each category's rate.
              Then the <strong>growth rate</strong> applies on top as lifestyle creep.
              The <strong>ceiling</strong> is dynamic—it grows as your portfolio grows, giving you upside when markets perform well.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
