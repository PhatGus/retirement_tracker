/**
 * Portfolio Health Bar — visual timeline showing portfolio health from age 50-90.
 * NEW SPENDING MODEL:
 * Green = planned spend < ceiling (upside available)
 * Yellow = planned spend within 10% of ceiling (90-100%)
 * Red = planned spend > ceiling (overspending)
 */

import { formatCurrency } from '../../utils/formatters.js';
import { HEALTH_STATUS } from '../../utils/retirementProjection.js';

const HEALTH_COLORS = {
  [HEALTH_STATUS.GREEN]: 'bg-emerald-500',
  [HEALTH_STATUS.YELLOW]: 'bg-yellow-500',
  [HEALTH_STATUS.RED]: 'bg-red-500',
};

const HEALTH_LABELS = {
  [HEALTH_STATUS.GREEN]: 'On Track',
  [HEALTH_STATUS.YELLOW]: 'Near Ceiling',
  [HEALTH_STATUS.RED]: 'Over Ceiling',
};

/**
 * @param {{
 *   projection: Array<{
 *     age: number,
 *     year: number,
 *     total: number,
 *     healthStatus: 'green' | 'yellow' | 'red',
 *     surplus: number,
 *   }>,
 * }} props
 */
export default function PortfolioHealthBar({ projection }) {
  if (!projection || projection.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Portfolio Health · Ages 50–90</h3>
        <p className="text-sm text-gray-500">No projection data available</p>
      </div>
    );
  }

  // Calculate summary stats
  const greenYears = projection.filter((p) => p.healthStatus === HEALTH_STATUS.GREEN).length;
  const yellowYears = projection.filter((p) => p.healthStatus === HEALTH_STATUS.YELLOW).length;
  const redYears = projection.filter((p) => p.healthStatus === HEALTH_STATUS.RED).length;
  const totalYears = projection.length;

  const finalBalance = projection[projection.length - 1]?.total ?? 0;
  const firstDeficitYear = projection.find((p) => p.healthStatus !== HEALTH_STATUS.GREEN);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">Portfolio Health · Ages 50–90</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Year-by-year coverage: spending capacity vs. expenses
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-sm font-semibold text-gray-900">
            {formatCurrency(finalBalance)} at 90
          </p>
          <p className="text-xs text-gray-400">Final portfolio value</p>
        </div>
      </div>

      {/* Health Bar */}
      <div className="flex gap-0.5 h-12 rounded-lg overflow-hidden border border-gray-200">
        {projection.map((row) => (
          <div
            key={row.age}
            className={`flex-1 ${HEALTH_COLORS[row.healthStatus]} relative group cursor-pointer transition-opacity hover:opacity-80`}
            title={`Age ${row.age} (${row.year}): ${HEALTH_LABELS[row.healthStatus]}`}
          >
            {/* Tooltip on hover */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
              <div className="bg-gray-900 text-white text-xs rounded-lg shadow-lg p-3 min-w-48">
                <p className="font-semibold mb-1">
                  Age {row.age} · {row.year}
                </p>
                <p className="text-gray-300">
                  Portfolio: {formatCurrency(row.total)}
                </p>
                <p className={row.surplus >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                  {row.surplus >= 0 ? 'Surplus' : 'Deficit'}: {formatCurrency(Math.abs(row.surplus))}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-4 text-xs">
        <div className="flex items-center gap-1.5">
          <span className={`w-3 h-3 rounded ${HEALTH_COLORS[HEALTH_STATUS.GREEN]}`} />
          <span className="text-gray-600">
            Surplus ({greenYears}/{totalYears} years)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`w-3 h-3 rounded ${HEALTH_COLORS[HEALTH_STATUS.YELLOW]}`} />
          <span className="text-gray-600">
            Minor Deficit ({yellowYears}/{totalYears} years)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`w-3 h-3 rounded ${HEALTH_COLORS[HEALTH_STATUS.RED]}`} />
          <span className="text-gray-600">
            Significant Deficit ({redYears}/{totalYears} years)
          </span>
        </div>
      </div>

      {/* Key Insights */}
      {firstDeficitYear && (
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="text-xs text-amber-800">
            <strong>First deficit:</strong> Age {firstDeficitYear.age} ({firstDeficitYear.year})
            — spending capacity falls short of planned expenses. Consider adding income, reducing
            expenses, or adjusting life events.
          </p>
        </div>
      )}

      {!firstDeficitYear && (
        <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
          <p className="text-xs text-emerald-800">
            <strong>Fully covered:</strong> Your portfolio's 4% spending capacity exceeds planned
            expenses every year from 50 to 90. You have room for additional life events or giving.
          </p>
        </div>
      )}
    </div>
  );
}
