/**
 * Summary statistics bar showing key metrics across retirement timeline.
 * Displays first surplus year, peak surplus, and total lifetime surplus.
 */

import { formatCurrency } from '../../utils/formatters.js';

/**
 * @param {{
 *   projection: Array<{
 *     age: number,
 *     year: number,
 *     ceiling: number,
 *     plannedSpend: number,
 *     upside: number,
 *   }>,
 * }} props
 */
export default function SpendingSummaryStats({ projection }) {
  // Find first year with surplus
  const firstSurplusYear = projection.find(p => p.upside > 0);

  // Find peak annual surplus
  const peakSurplus = projection.reduce((max, p) =>
    p.upside > max.upside ? p : max,
    projection[0] || { upside: -Infinity, age: 0 }
  );

  // Calculate total lifetime surplus
  const totalSurplus = projection.reduce((sum, p) => sum + Math.max(0, p.upside), 0);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="grid grid-cols-3 gap-8">
        {/* First Surplus Year */}
        <div>
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            First Surplus Year
          </div>
          {firstSurplusYear ? (
            <>
              <div className="text-2xl font-bold text-gray-900">
                Age {firstSurplusYear.age}
              </div>
              <div className="text-sm text-gray-500 mt-1">
                {firstSurplusYear.year}
              </div>
            </>
          ) : (
            <div className="text-lg text-gray-400">
              No surplus years
            </div>
          )}
        </div>

        {/* Peak Annual Surplus */}
        <div>
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Peak Annual Surplus
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {formatCurrency(peakSurplus.upside, { compact: true })}
          </div>
          <div className="text-sm text-gray-500 mt-1">
            at age {peakSurplus.age}
          </div>
        </div>

        {/* Total Lifetime Surplus */}
        <div>
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Total Lifetime Surplus
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {formatCurrency(totalSurplus, { compact: true })}
          </div>
          <div className="text-sm text-gray-500 mt-1">
            ages {projection[0]?.age}–{projection[projection.length - 1]?.age}
          </div>
        </div>
      </div>
    </div>
  );
}
