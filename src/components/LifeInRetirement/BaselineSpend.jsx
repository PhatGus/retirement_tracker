/**
 * Baseline Spend — read-only display of annual baseline expenses.
 * Links to Cash Flow tab for editing.
 */

import { formatCurrency } from '../../utils/formatters.js';

/**
 * @param {{
 *   baselineExpenses: number,
 *   retirementAge: number,
 *   onNavigateToCashFlow: () => void,
 * }} props
 */
export default function BaselineSpend({ baselineExpenses, retirementAge, onNavigateToCashFlow }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">Baseline Annual Spend</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            From Cash Flow tab — inflates at 2.5%/yr
          </p>
        </div>
        <button
          onClick={onNavigateToCashFlow}
          className="px-4 py-2 text-emerald-600 hover:text-emerald-700 border border-emerald-600 hover:border-emerald-700 text-sm font-medium rounded-lg transition-colors"
        >
          Go to Cash Flow →
        </button>
      </div>

      {/* Value Display */}
      <div className="flex items-baseline gap-3">
        <p className="text-4xl font-bold text-gray-900 tabular-nums">
          {formatCurrency(baselineExpenses)}
        </p>
        <p className="text-lg text-gray-500">/yr at age {retirementAge}</p>
      </div>

      {/* Info */}
      <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
        <p className="text-xs text-gray-600">
          <strong>What's included:</strong> Annual baseline expenses from the Cash Flow tab,
          summed at your retirement age (age {retirementAge}). This includes lifestyle costs,
          insurance, vacations, and recurring expenses. Life events (above) add on top of this
          baseline.
        </p>
      </div>

      {/* Projection Examples */}
      <div className="mt-4 grid grid-cols-4 gap-3 text-center">
        {[55, 60, 70, 80].map((age) => {
          const yearsElapsed = age - retirementAge;
          const inflatedExpenses = baselineExpenses * Math.pow(1.025, yearsElapsed);
          return (
            <div key={age} className="p-2 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500 mb-0.5">Age {age}</p>
              <p className="text-sm font-semibold text-gray-900 tabular-nums">
                {formatCurrency(inflatedExpenses, { compact: true })}
              </p>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-gray-400 mt-2 text-center">
        Projected baseline at sample ages (2.5% annual inflation)
      </p>
    </div>
  );
}
