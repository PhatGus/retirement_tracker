import { useState } from 'react';
import { formatCurrency, formatCurrencyCompact } from '../../utils/formatters.js';
import { calculateInheritance } from '../../utils/legacyProjection.js';
import { LEGACY_PROJECTION_START_AGE, LEGACY_PROJECTION_END_AGE } from '../../data/legacyConfig.js';

/**
 * Interactive slider to visualize inheritance split at any age.
 * Shows total portfolio, per-daughter split, and 4% SWR income.
 *
 * @param {{
 *   projection: Array<{age: number, year: number, total: number}>,
 * }} props
 */
export default function InheritanceCalculator({ projection }) {
  const [selectedAge, setSelectedAge] = useState(80);

  if (!projection || projection.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <p className="text-sm text-gray-500">No projection data available</p>
      </div>
    );
  }

  const inheritance = calculateInheritance(projection, selectedAge);
  const selectedRow = projection.find((p) => p.age === selectedAge);
  const year = selectedRow?.year ?? 0;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="mb-4">
        <h3 className="font-semibold text-gray-900">Girls' Inheritance</h3>
        <p className="text-xs text-gray-500 mt-1">
          Drag the slider to see what Vivian and Isla would inherit at any age
        </p>
      </div>

      {/* Age slider */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-700">Inheritance Age</label>
          <span className="text-lg font-bold text-indigo-600">
            Age {selectedAge} ({year})
          </span>
        </div>
        <input
          type="range"
          min={LEGACY_PROJECTION_START_AGE}
          max={LEGACY_PROJECTION_END_AGE}
          value={selectedAge}
          onChange={(e) => setSelectedAge(Number(e.target.value))}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
        />
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>Age {LEGACY_PROJECTION_START_AGE}</span>
          <span>Age {LEGACY_PROJECTION_END_AGE}</span>
        </div>
      </div>

      {/* Total portfolio */}
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-4 mb-4">
        <p className="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">
          Total Portfolio at Age {selectedAge}
        </p>
        <p className="text-3xl font-bold text-indigo-900 tabular-nums">
          {formatCurrency(inheritance.totalPortfolio)}
        </p>
      </div>

      {/* Split per daughter */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div className="bg-pink-50 rounded-xl p-4 border border-pink-200">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">👧</span>
            <p className="text-sm font-semibold text-gray-900">Vivian</p>
          </div>
          <p className="text-xs text-gray-600 mb-1">Lump sum</p>
          <p className="text-xl font-bold text-pink-900 tabular-nums">
            {formatCurrencyCompact(inheritance.perHeir)}
          </p>
          <p className="text-xs text-gray-600 mt-2 mb-1">Annual income (4% SWR)</p>
          <p className="text-lg font-semibold text-pink-700 tabular-nums">
            {formatCurrency(inheritance.annualIncomePerHeir)}/yr
          </p>
        </div>

        <div className="bg-purple-50 rounded-xl p-4 border border-purple-200">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">👧</span>
            <p className="text-sm font-semibold text-gray-900">Isla</p>
          </div>
          <p className="text-xs text-gray-600 mb-1">Lump sum</p>
          <p className="text-xl font-bold text-purple-900 tabular-nums">
            {formatCurrencyCompact(inheritance.perHeir)}
          </p>
          <p className="text-xs text-gray-600 mt-2 mb-1">Annual income (4% SWR)</p>
          <p className="text-lg font-semibold text-purple-700 tabular-nums">
            {formatCurrency(inheritance.annualIncomePerHeir)}/yr
          </p>
        </div>
      </div>

      <div className="text-xs text-gray-500 space-y-1">
        <p>
          <strong>Split evenly:</strong> Each daughter receives half of the total portfolio value.
        </p>
        <p>
          <strong>4% SWR:</strong> If invested and withdrawn at 4%/year, each daughter could sustain{' '}
          {formatCurrency(inheritance.annualIncomePerHeir)} annual income.
        </p>
        <p className="text-amber-600">
          <strong>Note:</strong> This calculator assumes the portfolio grows net of expenses as shown
          in the Wealth Timeline. Actual inheritance depends on longevity, expenses, and market returns.
        </p>
      </div>
    </div>
  );
}
