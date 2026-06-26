/**
 * Detailed spending table showing year-by-year breakdown with expandable categories.
 * One row per year from retirement to age 90.
 * Color-coded rows: green (surplus > 10%), white (within 10%), red (deficit).
 */

import { useState } from 'react';
import { formatCurrency } from '../../utils/formatters.js';
import { getCategoryBreakdownAtAge } from '../../utils/retirementExpenses.js';

const FULL_ACCESS_AGE = 60;

/**
 * @param {{
 *   projection: Array<{
 *     age: number,
 *     year: number,
 *     accessible: number,
 *     restricted: number,
 *     total: number,
 *     ceiling: number,
 *     plannedSpend: number,
 *     upside: number,
 *     floor: number,
 *     growthAdjusted: number,
 *     eventCosts: number,
 *   }>,
 *   expenseCategories: Array<{
 *     id: string,
 *     label: string,
 *     annualAmount: number,
 *     inflationRate: number,
 *     startAge: number,
 *     endAge: number | null,
 *     category: string,
 *   }>,
 *   retirementAge: number,
 * }} props
 */
export default function SpendingTable({ projection, expenseCategories, retirementAge }) {
  const [expandedRows, setExpandedRows] = useState(new Set());

  const toggleRow = (age) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(age)) {
      newExpanded.delete(age);
    } else {
      newExpanded.add(age);
    }
    setExpandedRows(newExpanded);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Year-by-Year Breakdown</h3>
        <p className="text-sm text-gray-500 mt-1">
          Click any row to see expense category details
        </p>
      </div>

      <div className="overflow-auto max-h-[600px]">
        <table className="w-full">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Age</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Year</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Spendable Portfolio</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Spending Capacity (4%)</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Planned Spend</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Surplus / Deficit</th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider w-20">Details</th>
            </tr>
          </thead>
          <tbody>
            {projection.map((row) => {
              const spendablePortfolio = row.age >= FULL_ACCESS_AGE ? row.total : row.accessible;
              const surplus = row.upside;
              const surplusRatio = row.ceiling > 0 ? surplus / row.ceiling : 0;

              // Determine row color
              let rowColorClass = 'bg-white hover:bg-gray-50';
              if (surplusRatio > 0.1) {
                rowColorClass = 'bg-emerald-50 hover:bg-emerald-100';
              } else if (surplus < 0) {
                rowColorClass = 'bg-red-50 hover:bg-red-100';
              }

              const isExpanded = expandedRows.has(row.age);

              return (
                <tr key={row.age} className={`border-b border-gray-100 ${rowColorClass} transition-colors cursor-pointer`} onClick={() => toggleRow(row.age)}>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{row.age}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{row.year}</td>
                  <td className="px-4 py-3 text-sm text-right font-medium text-gray-900">
                    {formatCurrency(spendablePortfolio, { compact: true })}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-900">
                    {formatCurrency(row.ceiling, { compact: true })}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-900">
                    {formatCurrency(row.plannedSpend, { compact: true })}
                  </td>
                  <td className={`px-4 py-3 text-sm text-right font-semibold ${surplus >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {surplus >= 0 ? '+' : ''}{formatCurrency(surplus, { compact: true })}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleRow(row.age);
                      }}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                      aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                    >
                      <svg
                        className={`w-5 h-5 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Expanded row details */}
        {projection.map((row) => {
          const isExpanded = expandedRows.has(row.age);
          if (!isExpanded) return null;

          // Get category breakdown for this age
          const categoryBreakdown = getCategoryBreakdownAtAge({
            categories: expenseCategories,
            targetAge: row.age,
            retirementAge,
          });

          return (
            <div key={`expanded-${row.age}`} className="border-b border-gray-200 bg-gray-50 px-6 py-4">
              <div className="max-w-2xl">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">
                  Expense Categories at Age {row.age}
                </h4>
                <div className="space-y-2">
                  {categoryBreakdown.map((cat) => (
                    <div key={cat.id} className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">{cat.label}</span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(cat.amount, { compact: true })}
                      </span>
                    </div>
                  ))}

                  {row.eventCosts > 0 && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Life events</span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(row.eventCosts, { compact: true })}
                      </span>
                    </div>
                  )}

                  <div className="border-t border-gray-300 pt-2 mt-2 flex justify-between items-center text-sm font-semibold">
                    <span className="text-gray-900">Total</span>
                    <span className="text-gray-900">
                      {formatCurrency(row.plannedSpend, { compact: true })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
