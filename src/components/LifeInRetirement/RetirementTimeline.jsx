/**
 * Retirement Timeline — scrollable cards showing year-by-year breakdown.
 * NEW SPENDING MODEL:
 * - Collapsed (default): Portfolio, Planned Spend, Upside
 * - Expanded: Floor, Growth-adjusted, Life events, Ceiling breakdown
 * - Health color: green (upside available), yellow (near ceiling), red (over ceiling)
 */

import { useState } from 'react';
import { formatCurrency } from '../../utils/formatters.js';
import { HEALTH_STATUS } from '../../utils/retirementProjection.js';
import { isEventActiveAtAge } from '../../data/lifeEvents.js';
import { FULL_ACCESS_AGE } from '../../utils/cashflow.js';

const HEALTH_BG_COLORS = {
  [HEALTH_STATUS.GREEN]: 'bg-emerald-50 border-emerald-200',
  [HEALTH_STATUS.YELLOW]: 'bg-yellow-50 border-yellow-200',
  [HEALTH_STATUS.RED]: 'bg-red-50 border-red-200',
};

const HEALTH_TEXT_COLORS = {
  [HEALTH_STATUS.GREEN]: 'text-emerald-700',
  [HEALTH_STATUS.YELLOW]: 'text-yellow-700',
  [HEALTH_STATUS.RED]: 'text-red-700',
};

/**
 * @param {{
 *   projection: Array<{
 *     age: number,
 *     year: number,
 *     accessible: number,
 *     restricted: number,
 *     restrictedBeforeMerge: number,
 *     total: number,
 *     floor: number,
 *     growthAdjusted: number,
 *     eventCosts: number,
 *     plannedSpend: number,
 *     ceiling: number,
 *     upside: number,
 *     healthStatus: 'green' | 'yellow' | 'red',
 *   }>,
 *   events: Array<{
 *     id: string,
 *     label: string,
 *     icon: string,
 *     startAge: number,
 *     endAge: number | null,
 *   }>,
 * }} props
 */
export default function RetirementTimeline({ projection, events }) {
  const [expandedAges, setExpandedAges] = useState(new Set());

  const toggleExpanded = (age) => {
    setExpandedAges((prev) => {
      const next = new Set(prev);
      if (next.has(age)) {
        next.delete(age);
      } else {
        next.add(age);
      }
      return next;
    });
  };

  if (!projection || projection.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Retirement Timeline</h3>
        <p className="text-sm text-gray-500">No projection data available</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="mb-4">
        <h3 className="font-semibold text-gray-900">Retirement Timeline</h3>
        <p className="text-xs text-gray-400 mt-0.5">
          Scroll to see year-by-year details from age 50 to 90
        </p>
      </div>

      {/* Scrollable timeline */}
      <div className="overflow-x-auto pb-2 -mx-6 px-6">
        <div className="flex gap-3 min-w-max">
          {projection.map((row) => {
            const activeEvents = events.filter((event) => isEventActiveAtAge(event, row.age));
            const isFirstYear = row.age === projection[0].age;
            const isMilestone = row.age % 5 === 0;
            const isUnlockAge = row.age === FULL_ACCESS_AGE;
            const isBridgePeriod = row.age < FULL_ACCESS_AGE;

            return (
              <div
                key={row.age}
                className={`flex-shrink-0 ${isUnlockAge ? 'w-72' : 'w-56'} border rounded-lg p-4 transition-all hover:shadow-md ${
                  HEALTH_BG_COLORS[row.healthStatus]
                } ${isMilestone ? 'ring-2 ring-gray-900 ring-offset-2' : ''} ${
                  isUnlockAge ? 'ring-4 ring-purple-500 ring-offset-4' : ''
                }`}
              >
                {/* Age & Year */}
                <div className="flex items-baseline justify-between mb-3">
                  <h4 className="text-lg font-bold text-gray-900">
                    Age {row.age}
                    {isFirstYear && (
                      <span className="ml-2 text-xs font-normal text-emerald-600">
                        Retirement
                      </span>
                    )}
                    {isUnlockAge && (
                      <span className="ml-2 text-lg">🔓</span>
                    )}
                  </h4>
                  <span className="text-xs text-gray-500">{row.year}</span>
                </div>

                {/* Portfolio Balance - Bridge Period (ages 50-59) */}
                {isBridgePeriod && (
                  <div className="mb-3 space-y-2">
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Spendable Portfolio</p>
                      <p className="text-lg font-semibold text-gray-900 tabular-nums">
                        {formatCurrency(row.accessible, { compact: true })}
                      </p>
                    </div>
                    {row.restricted > 0 && (
                      <div className="pt-2 border-t border-gray-200">
                        <p className="text-xs text-gray-400 mb-0.5">Locked (age 60+)</p>
                        <p className="text-sm font-medium text-gray-500 tabular-nums">
                          {formatCurrency(row.restricted, { compact: true })}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Portfolio Balance - Unlock Age (age 60) */}
                {isUnlockAge && (
                  <div className="mb-3 space-y-2 bg-purple-50 border border-purple-200 rounded-lg p-3 -mx-1">
                    <div className="text-xs font-semibold text-purple-900 mb-2">
                      🔓 Full Access Unlocked
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">Previously accessible</span>
                        <span className="text-gray-900 tabular-nums">
                          {formatCurrency(row.accessible - row.restrictedBeforeMerge, { compact: true })}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">+ Retirement accounts</span>
                        <span className="text-gray-900 tabular-nums">
                          {formatCurrency(row.restrictedBeforeMerge, { compact: true })}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-semibold pt-2 border-t border-purple-200">
                        <span className="text-purple-900">Combined Portfolio</span>
                        <span className="text-purple-900 tabular-nums">
                          {formatCurrency(row.total, { compact: true })}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Portfolio Balance - Full Access (ages 61+) */}
                {!isBridgePeriod && !isUnlockAge && (
                  <div className="mb-3">
                    <p className="text-xs text-gray-500 mb-0.5">Portfolio</p>
                    <p className="text-lg font-semibold text-gray-900 tabular-nums">
                      {formatCurrency(row.total, { compact: true })}
                    </p>
                  </div>
                )}

                {/* Spending — Collapsed View (default) */}
                {!expandedAges.has(row.age) && (
                  <div className="mb-3 space-y-2">
                    {/* Planned Spend */}
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Planned</p>
                      <p className="text-lg font-semibold text-gray-900 tabular-nums">
                        {formatCurrency(row.plannedSpend, { compact: true })}
                      </p>
                    </div>

                    {/* Upside Badge */}
                    <div
                      className={`p-2 rounded ${
                        row.upside >= 0 ? 'bg-emerald-100' : 'bg-red-100'
                      }`}
                    >
                      <p className="text-xs text-gray-600">
                        {row.upside >= 0 ? 'Upside available' : 'Over ceiling'}
                      </p>
                      <p
                        className={`text-sm font-semibold tabular-nums ${
                          row.upside >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {row.upside >= 0 ? '+' : ''}
                        {formatCurrency(row.upside, { compact: true })}
                        {row.upside >= 0 && ' ✅'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Spending — Expanded View */}
                {expandedAges.has(row.age) && (
                  <div className="mb-3 space-y-2">
                    {/* Floor */}
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Spending floor</span>
                      <span className="text-gray-700 tabular-nums">
                        {formatCurrency(row.floor, { compact: true })}
                      </span>
                    </div>

                    {/* Growth Adjustment */}
                    {row.growthAdjusted !== row.floor && (
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">+ Growth rate</span>
                        <span className="text-gray-700 tabular-nums">
                          {formatCurrency(row.growthAdjusted - row.floor, { compact: true })}
                        </span>
                      </div>
                    )}

                    {/* Life Events */}
                    {row.eventCosts > 0 && (
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">+ Life events</span>
                        <span className="text-gray-700 tabular-nums">
                          {formatCurrency(row.eventCosts, { compact: true })}
                        </span>
                      </div>
                    )}

                    {/* Planned Total */}
                    <div className="flex justify-between text-xs font-semibold pt-1 border-t border-gray-200">
                      <span className="text-gray-700">Planned spend</span>
                      <span className="text-gray-900 tabular-nums">
                        {formatCurrency(row.plannedSpend, { compact: true })}
                      </span>
                    </div>

                    {/* Ceiling */}
                    <div className="flex justify-between text-xs pt-2 border-t border-gray-200">
                      <span className="text-gray-500">Spending ceiling</span>
                      <span className="text-gray-700 tabular-nums">
                        {formatCurrency(row.ceiling, { compact: true })}
                      </span>
                    </div>

                    {/* Upside */}
                    <div
                      className={`mt-2 p-2 rounded ${
                        row.upside >= 0 ? 'bg-emerald-100' : 'bg-red-100'
                      }`}
                    >
                      <p className="text-xs text-gray-600">
                        {row.upside >= 0 ? 'Upside available' : 'Over ceiling'}
                      </p>
                      <p
                        className={`text-sm font-semibold tabular-nums ${
                          row.upside >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {row.upside >= 0 ? '+' : ''}
                        {formatCurrency(row.upside, { compact: true })}
                        {row.upside >= 0 && ' ✅'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Expand/Collapse Toggle */}
                <button
                  onClick={() => toggleExpanded(row.age)}
                  className="w-full mb-3 text-xs text-gray-500 hover:text-gray-700 font-medium flex items-center justify-center gap-1"
                >
                  {expandedAges.has(row.age) ? '▴' : '▾'}
                  <span>{expandedAges.has(row.age) ? 'collapse' : 'expand'}</span>
                </button>

                {/* Active Events */}
                {activeEvents.length > 0 && (
                  <div className="pt-2 border-t border-gray-200">
                    <p className="text-xs text-gray-500 mb-1.5">Active Events</p>
                    <div className="flex flex-wrap gap-1">
                      {activeEvents.map((event) => (
                        <span
                          key={event.id}
                          className="inline-flex items-center gap-1 text-xs bg-white border border-gray-200 rounded px-2 py-0.5"
                          title={event.label}
                        >
                          <span>{event.icon}</span>
                          <span className="text-gray-700 truncate max-w-[120px]">
                            {event.label}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Instructions */}
      <p className="text-xs text-gray-400 mt-3">
        Milestone years (ages 50, 55, 60, etc.) are highlighted with a dark ring.
        Scroll horizontally to explore your full retirement journey.
      </p>
    </div>
  );
}
