import { useState } from 'react';
import { formatCurrency, safeNum } from '../../utils/formatters.js';
import { ALLOCATION_CATEGORIES } from '../../data/spendingFreedomConfig.js';
import {
  sumAllocations,
  computeUnallocated,
  isOverAllocated,
  addAllocation,
  removeAllocation,
} from '../../utils/paycheckPlan.js';

/**
 * Reusable allocation table component for both monthly and bonus allocations.
 *
 * @param {{
 *   title: string,
 *   allocations: Array<{id: string, label: string, amount: number, category: string, locked?: boolean}>,
 *   availableSpend: number,
 *   onChange: (allocations: Array) => void,
 *   testIdPrefix: string,
 * }} props
 */
export default function AllocationTable({ title, allocations, availableSpend, onChange, testIdPrefix }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState('lifestyle');

  const allocated = sumAllocations(allocations);
  const unallocated = computeUnallocated(availableSpend, allocations);
  const overAllocated = isOverAllocated(availableSpend, allocations);

  const handleAdd = () => {
    const amount = safeNum(newAmount);
    if (!newLabel.trim() || amount <= 0) return;

    const updated = addAllocation(allocations, newLabel.trim(), amount, newCategory);
    onChange(updated);

    // Reset form
    setNewLabel('');
    setNewAmount('');
    setNewCategory('lifestyle');
    setShowAddForm(false);
  };

  const handleRemove = (id) => {
    const updated = removeAllocation(allocations, id);
    onChange(updated);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    } else if (e.key === 'Escape') {
      setShowAddForm(false);
      setNewLabel('');
      setNewAmount('');
    }
  };

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-gray-700 uppercase tracking-wide">{title}</h4>

      {allocations.length > 0 && (
        <div className="space-y-2">
          {allocations.map((alloc) => (
            <AllocationRow
              key={alloc.id}
              allocation={alloc}
              onRemove={handleRemove}
              testIdPrefix={testIdPrefix}
            />
          ))}
        </div>
      )}

      <div className="border-t border-gray-200 pt-2 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">Allocated</span>
          <span className="font-semibold tabular-nums">{formatCurrency(allocated)}</span>
        </div>
        <div className="flex justify-between">
          <span className={`font-medium ${unallocated >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {unallocated >= 0 ? 'Unallocated / Free' : 'Over-allocated'}
          </span>
          <span className={`font-bold tabular-nums ${unallocated >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {formatCurrency(Math.abs(unallocated))}
          </span>
        </div>
        {overAllocated && (
          <p className="text-xs text-rose-600 pt-1">
            Over by {formatCurrency(Math.abs(unallocated))} — reduce an allocation or increase surplus
          </p>
        )}
      </div>

      {showAddForm ? (
        <div
          className="bg-gray-50 rounded-lg p-3 space-y-2 border border-gray-200"
          data-testid={`${testIdPrefix}-add-form`}
        >
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Label"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={handleKeyDown}
              className="border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              data-testid={`${testIdPrefix}-label-input`}
              autoFocus
            />
            <div className="flex items-center gap-1">
              <span className="text-gray-400 text-sm">$</span>
              <input
                type="number"
                placeholder="Amount"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                onKeyDown={handleKeyDown}
                min="1"
                step="1"
                className="flex-1 border border-gray-300 rounded px-2 py-1.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-400"
                data-testid={`${testIdPrefix}-amount-input`}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="text-xs border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              data-testid={`${testIdPrefix}-category-select`}
            >
              {Object.entries(ALLOCATION_CATEGORIES).map(([key, { label }]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setNewLabel('');
                  setNewAmount('');
                }}
                className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1"
              >
                Cancel
              </button>
              <button
                onClick={handleAdd}
                className="text-xs bg-emerald-600 text-white px-3 py-1 rounded hover:bg-emerald-700"
                data-testid={`${testIdPrefix}-add-button`}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowAddForm(true)}
          className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
          data-testid={`${testIdPrefix}-show-add`}
        >
          + Add expense
        </button>
      )}
    </div>
  );
}

function AllocationRow({ allocation, onRemove, testIdPrefix }) {
  const { id, label, amount, category, locked } = allocation;
  const categoryInfo = ALLOCATION_CATEGORIES[category] || ALLOCATION_CATEGORIES.lifestyle;

  return (
    <div
      className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
      data-testid={`${testIdPrefix}-row-${id}`}
    >
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <span className="text-sm font-medium text-gray-900 truncate">{label}</span>
        <span className={`text-xs px-2 py-0.5 rounded-full ${categoryInfo.color}`}>
          {categoryInfo.label}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className="text-sm font-semibold tabular-nums text-gray-900">
          {formatCurrency(safeNum(amount))}
        </span>

        {locked ? (
          <span className="text-gray-400 text-sm" title="Locked — adjust via slider above">
            🔒
          </span>
        ) : (
          <button
            onClick={() => onRemove(id)}
            className="text-gray-400 hover:text-rose-600 text-sm w-5 h-5 flex items-center justify-center"
            aria-label={`Remove ${label}`}
            data-testid={`${testIdPrefix}-remove-${id}`}
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
