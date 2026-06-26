/**
 * Legacy Planning — inheritance calculator and milestone table.
 * Shows portfolio value at different ages and calculates inheritance split.
 */

import { useState } from 'react';
import { formatCurrency } from '../../utils/formatters.js';
import { getMilestoneData, calculateInheritance } from '../../utils/retirementProjection.js';

const MILESTONE_AGES = [60, 70, 75, 80, 90];
const NUMBER_OF_HEIRS = 2; // Vivian and Isla

/**
 * @param {{
 *   projection: Array<{
 *     age: number,
 *     year: number,
 *     total: number,
 *     spendingCapacity: number,
 *     totalExpenses: number,
 *     surplus: number,
 *     healthStatus: 'green' | 'yellow' | 'red',
 *   }>,
 * }} props
 */
export default function LegacyPlanning({ projection }) {
  const [inheritanceAge, setInheritanceAge] = useState(80);

  if (!projection || projection.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-semibold text-gray-900">Legacy Planning</h3>
        <p className="text-sm text-gray-500 mt-2">No projection data available</p>
      </div>
    );
  }

  const milestones = getMilestoneData(projection, MILESTONE_AGES);
  const inheritance = calculateInheritance(projection, inheritanceAge, NUMBER_OF_HEIRS);

  return (
    <div className="space-y-6">
      {/* Girls' Inheritance Calculator */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Girls' Inheritance</h3>
        <p className="text-xs text-gray-400 mb-4">
          Adjust the slider to see portfolio split at different ages
        </p>

        {/* Slider */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Inheritance Age: {inheritanceAge}
          </label>
          <input
            type="range"
            min={50}
            max={90}
            step={1}
            value={inheritanceAge}
            onChange={(e) => setInheritanceAge(parseInt(e.target.value, 10))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>Age 50</span>
            <span>Age 70</span>
            <span>Age 90</span>
          </div>
        </div>

        {/* Inheritance Breakdown */}
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500 mb-1">Total Portfolio</p>
            <p className="text-xl font-bold text-gray-900">
              {formatCurrency(inheritance.totalPortfolio, { compact: true })}
            </p>
          </div>
          <div className="p-4 bg-emerald-50 rounded-lg">
            <p className="text-xs text-emerald-700 mb-1">Per Daughter</p>
            <p className="text-xl font-bold text-emerald-900">
              {formatCurrency(inheritance.perHeir, { compact: true })}
            </p>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-xs text-blue-700 mb-1">Annual Income (4%)</p>
            <p className="text-xl font-bold text-blue-900">
              {formatCurrency(inheritance.annualIncomePerHeir, { compact: true })}
            </p>
          </div>
        </div>

        {/* Daughters Info */}
        <div className="mt-4 p-3 bg-purple-50 border border-purple-200 rounded-lg">
          <p className="text-xs text-purple-900 mb-2">
            <strong>Your daughters:</strong>
          </p>
          <div className="flex gap-4 text-xs">
            <div>
              <p className="font-medium text-purple-900">Vivian (b. 2020)</p>
              <p className="text-purple-700">
                Age at inheritance: {projection.find((p) => p.age === inheritanceAge)?.year ? projection.find((p) => p.age === inheritanceAge).year - 2020 : '—'}
              </p>
            </div>
            <div>
              <p className="font-medium text-purple-900">Isla (b. 2023)</p>
              <p className="text-purple-700">
                Age at inheritance: {projection.find((p) => p.age === inheritanceAge)?.year ? projection.find((p) => p.age === inheritanceAge).year - 2023 : '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Legacy Milestone Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Legacy Milestones</h3>
        <p className="text-xs text-gray-400 mb-4">
          Portfolio value at key ages
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 px-3 font-semibold text-gray-600">Age</th>
                <th className="text-right py-2 px-3 font-semibold text-gray-600">Portfolio Value</th>
                <th className="text-right py-2 px-3 font-semibold text-gray-600">Annual Expenses</th>
                <th className="text-right py-2 px-3 font-semibold text-gray-600">Surplus/Deficit</th>
                <th className="text-center py-2 px-3 font-semibold text-gray-600">Health</th>
              </tr>
            </thead>
            <tbody>
              {milestones.map((milestone) => {
                const healthColors = {
                  green: 'bg-emerald-100 text-emerald-700',
                  yellow: 'bg-yellow-100 text-yellow-700',
                  red: 'bg-red-100 text-red-700',
                };

                return (
                  <tr key={milestone.age} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-3 font-medium text-gray-900">{milestone.age}</td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold text-gray-900">
                      {formatCurrency(milestone.portfolioValue, { compact: true })}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-gray-700">
                      {formatCurrency(milestone.totalExpenses, { compact: true })}
                    </td>
                    <td
                      className={`py-3 px-3 text-right tabular-nums font-medium ${
                        milestone.surplus >= 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {milestone.surplus >= 0 ? '+' : ''}
                      {formatCurrency(milestone.surplus, { compact: true })}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                          healthColors[milestone.healthStatus]
                        }`}
                      >
                        {milestone.healthStatus === 'green' ? '✓' : milestone.healthStatus === 'yellow' ? '◐' : '✗'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Key Insights */}
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-xs text-blue-900">
            <strong>Planning note:</strong> These projections account for baseline expenses,
            life events, and giving. Portfolio values shown are net of all planned withdrawals
            and adjusted for expected investment returns.
          </p>
        </div>
      </div>
    </div>
  );
}
