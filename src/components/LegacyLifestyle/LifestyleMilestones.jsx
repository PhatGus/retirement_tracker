import { useState } from 'react';
import { formatCurrency, formatCurrencyCompact } from '../../utils/formatters.js';
import { whenAffordable, calculateLifestyleImpact, createCustomLifestyleItem } from '../../utils/legacyProjection.js';
import { DEFAULT_LIFESTYLE_MILESTONES, MILESTONE_CATEGORIES } from '../../data/legacyConfig.js';
import { OWNER_PROFILE } from '../../data/accounts.js';

/**
 * Lifestyle milestone cards showing when upgrades become affordable.
 *
 * @param {{
 *   projection: Array<{age: number, surplus: number}>,
 *   accessibleBalance: number,
 *   retirementTarget: number,
 *   customItems: Array,
 *   onAddCustomItem: (item) => void,
 *   onRemoveCustomItem: (itemId) => void,
 * }} props
 */
export default function LifestyleMilestones({
  projection,
  accessibleBalance,
  retirementTarget,
  customItems = [],
  onAddCustomItem,
  onRemoveCustomItem,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({
    label: '',
    purchaseCost: 0,
    annualCarryCost: 0,
  });

  if (!projection || projection.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <p className="text-sm text-gray-500">No projection data available</p>
      </div>
    );
  }

  const currentAge = OWNER_PROFILE.age;
  const retirementAge = OWNER_PROFILE.retirementAge;
  const isPreRetirement = currentAge < retirementAge;

  // Combine default and custom items
  const allItems = [...DEFAULT_LIFESTYLE_MILESTONES, ...customItems];

  const handleAddCustomItem = () => {
    if (!newItem.label.trim()) return;

    const item = createCustomLifestyleItem(
      newItem.label,
      Number(newItem.purchaseCost),
      Number(newItem.annualCarryCost)
    );

    onAddCustomItem(item);
    setNewItem({ label: '', purchaseCost: 0, annualCarryCost: 0 });
    setShowAddForm(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-gray-900">Lifestyle Milestones</h3>
          <p className="text-xs text-gray-500 mt-1">
            When can you afford specific upgrades? Each card shows affordability and impact.
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="text-xs px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shrink-0"
        >
          + Add custom
        </button>
      </div>

      {/* Add custom item form */}
      {showAddForm && (
        <div className="mb-6 bg-gray-50 rounded-xl p-4 border border-gray-200">
          <h4 className="text-sm font-semibold text-gray-900 mb-3">Add Custom Milestone</h4>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Label</label>
              <input
                type="text"
                value={newItem.label}
                onChange={(e) => setNewItem({ ...newItem, label: e.target.value })}
                placeholder="e.g., RV purchase"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Purchase cost</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
                  <input
                    type="number"
                    value={newItem.purchaseCost}
                    onChange={(e) => setNewItem({ ...newItem, purchaseCost: e.target.value })}
                    className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    step="1000"
                    min="0"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Annual cost</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
                  <input
                    type="number"
                    value={newItem.annualCarryCost}
                    onChange={(e) => setNewItem({ ...newItem, annualCarryCost: e.target.value })}
                    className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    step="1000"
                    min="0"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleAddCustomItem}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Add milestone
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 bg-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Milestone cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {allItems.map((item) => (
          <MilestoneCard
            key={item.id}
            item={item}
            projection={projection}
            accessibleBalance={accessibleBalance}
            retirementTarget={retirementTarget}
            isPreRetirement={isPreRetirement}
            onRemove={item.isCustom ? () => onRemoveCustomItem(item.id) : null}
          />
        ))}
      </div>
    </div>
  );
}

function MilestoneCard({
  item,
  projection,
  accessibleBalance,
  retirementTarget,
  isPreRetirement,
  onRemove,
}) {
  const affordability = whenAffordable(projection, item.annualCarryCost);
  const impact = calculateLifestyleImpact({
    accessibleBalance,
    retirementTarget,
    purchaseCost: item.purchaseCost,
    annualCarryCost: item.annualCarryCost,
    isPreRetirement,
  });

  const categoryConfig = MILESTONE_CATEGORIES[item.category] || MILESTONE_CATEGORIES.custom;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="font-semibold text-gray-900 text-sm">{item.label}</h4>
          {item.description && (
            <p className="text-xs text-gray-500 mt-0.5">{item.description}</p>
          )}
        </div>
        {onRemove && (
          <button
            onClick={onRemove}
            className="text-gray-400 hover:text-red-600 transition-colors"
            title="Remove custom item"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <div className={`inline-block px-2 py-0.5 rounded text-xs font-medium mb-3 ${categoryConfig.color}`}>
        {categoryConfig.label}
      </div>

      <div className="space-y-2 mb-3">
        {item.purchaseCost > 0 && (
          <div className="flex justify-between text-xs">
            <span className="text-gray-600">Purchase</span>
            <span className="font-medium text-gray-900 tabular-nums">
              {formatCurrencyCompact(item.purchaseCost)}
            </span>
          </div>
        )}
        {item.annualCarryCost > 0 && (
          <div className="flex justify-between text-xs">
            <span className="text-gray-600">Annual cost</span>
            <span className="font-medium text-gray-900 tabular-nums">
              {formatCurrencyCompact(item.annualCarryCost)}/yr
            </span>
          </div>
        )}
      </div>

      {/* Affordability status */}
      {affordability.affordableAge !== null ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
          <p className="text-xs font-semibold text-emerald-900 mb-1">
            {affordability.isCurrentlyAffordable ? '✓ Affordable now' : `Affordable at age ${affordability.affordableAge}`}
          </p>
          {!affordability.isCurrentlyAffordable && (
            <p className="text-xs text-emerald-700">
              Surplus covers annual cost starting {affordability.affordableYear}
            </p>
          )}
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <p className="text-xs font-semibold text-amber-900 mb-1">Not yet affordable</p>
          <p className="text-xs text-amber-700">
            Annual surplus never fully covers this item in the projection
          </p>
        </div>
      )}

      {/* Pre-retirement impact */}
      {isPreRetirement && item.purchaseCost > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-xs text-gray-600 mb-1">Impact if purchased today:</p>
          <p className={`text-xs font-medium ${impact.targetStillMet ? 'text-emerald-700' : 'text-red-700'}`}>
            {impact.message}
          </p>
        </div>
      )}
    </div>
  );
}
