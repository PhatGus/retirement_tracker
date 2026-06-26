import { formatCurrency, formatCurrencyCompact } from '../../utils/formatters.js';
import { calculateGivingImpact } from '../../utils/legacyProjection.js';
import { GIVING_TYPES } from '../../data/legacyConfig.js';

/**
 * Annual giving budget calculator showing impact on inheritance.
 *
 * @param {{
 *   projection: Array<{age: number, total: number}>,
 *   annualGiving: number,
 *   givingStartAge: number,
 *   givingType: 'daf' | 'direct',
 *   onUpdate: (updates: {annualGiving?: number, givingStartAge?: number, givingType?: string}) => void,
 * }} props
 */
export default function GivingBudget({
  projection,
  annualGiving,
  givingStartAge,
  givingType,
  onUpdate,
}) {
  if (!projection || projection.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <p className="text-sm text-gray-500">No projection data available</p>
      </div>
    );
  }

  const givingImpact = calculateGivingImpact(projection, annualGiving, givingStartAge);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="mb-4">
        <h3 className="font-semibold text-gray-900">Annual Giving Budget</h3>
        <p className="text-xs text-gray-500 mt-1">
          Plan charitable giving without touching principal — how much can you give annually?
        </p>
      </div>

      {/* Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Annual giving target
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
            <input
              type="number"
              value={annualGiving}
              onChange={(e) => onUpdate({ annualGiving: Number(e.target.value) })}
              className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              step="1000"
              min="0"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Start giving at age
          </label>
          <input
            type="number"
            value={givingStartAge}
            onChange={(e) => onUpdate({ givingStartAge: Number(e.target.value) })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            min="50"
            max="90"
          />
        </div>
      </div>

      {/* Giving type toggle (display only) */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Giving method</label>
        <div className="flex gap-3">
          {Object.values(GIVING_TYPES).map((type) => (
            <button
              key={type.key}
              onClick={() => onUpdate({ givingType: type.key })}
              className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                givingType === type.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {GIVING_TYPES[givingType]?.description ?? 'Select a giving method'}
        </p>
      </div>

      {/* Impact display */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-200">
        <h4 className="text-sm font-semibold text-gray-900 mb-4">Lifetime Giving Impact</h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-xs text-gray-600 mb-1">Total given over lifetime</p>
            <p className="text-2xl font-bold text-indigo-900 tabular-nums">
              {formatCurrencyCompact(givingImpact.totalGiven)}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-600 mb-1">Impact on final portfolio</p>
            <p className="text-2xl font-bold text-amber-700 tabular-nums">
              -{formatCurrencyCompact(givingImpact.impactOnInheritance)}
            </p>
          </div>
        </div>

        <div className="border-t border-blue-200 pt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-600">Portfolio without giving</span>
            <span className="text-sm font-semibold text-gray-900 tabular-nums">
              {formatCurrencyCompact(givingImpact.portfolioWithoutGiving)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-600">Portfolio with giving</span>
            <span className="text-sm font-semibold text-emerald-700 tabular-nums">
              {formatCurrencyCompact(givingImpact.portfolioWithGiving)}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 text-xs text-gray-500 space-y-1">
        <p>
          <strong>Calculation:</strong> Annual giving of {formatCurrency(annualGiving)} from age{' '}
          {givingStartAge} to 90 reduces final portfolio by approximately{' '}
          {formatCurrencyCompact(givingImpact.impactOnInheritance)} (including lost compound growth).
        </p>
        <p>
          <strong>Each daughter would inherit:</strong>{' '}
          {formatCurrencyCompact(givingImpact.portfolioWithGiving / 2)} instead of{' '}
          {formatCurrencyCompact(givingImpact.portfolioWithoutGiving / 2)}.
        </p>
        <p className="text-amber-600">
          <strong>Note:</strong> This is a simplified estimate. Actual impact depends on portfolio
          returns, surplus availability, and whether giving comes from principal or surplus.
        </p>
      </div>
    </div>
  );
}
