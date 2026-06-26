/**
 * Simple Expense Editor for the simplified retirement tracker
 * Allows users to edit their spending categories directly
 */

import { useState } from 'react';
import { useGlobalPlan } from '../store/GlobalPlanContext.jsx';
import { OWNER_PROFILE } from '../data/accounts.js';
import { formatCurrency, formatPercent } from '../utils/formatters.js';

export default function SimpleExpenseEditor() {
  const {
    globalPlan,
    retirementAnnualExpenses,
    updateExpenseCategory,
    addExpenseCategory,
    removeExpenseCategory,
  } = useGlobalPlan();

  const categories = globalPlan.expenseCategories || [];
  const retirementAge = OWNER_PROFILE.retirementAge;
  const [isExpanded, setIsExpanded] = useState(false);

  // Calculate total spending at retirement
  const totalAtRetirement = categories.reduce((sum, cat) => {
    if (cat.startAge <= retirementAge && (!cat.endAge || cat.endAge >= retirementAge)) {
      return sum + cat.annualAmount;
    }
    return sum;
  }, 0);

  const handleUpdateAmount = (categoryId, value) => {
    const parsed = parseFloat(value) || 0;
    updateExpenseCategory(categoryId, { annualAmount: parsed });
  };

  const handleUpdateInflation = (categoryId, value) => {
    const parsed = parseFloat(value) / 100 || 0;
    updateExpenseCategory(categoryId, { inflationRate: parsed });
  };

  const handleUpdateAges = (categoryId, field, value) => {
    const parsed = value === '' ? null : parseInt(value, 10) || null;
    updateExpenseCategory(categoryId, { [field]: parsed });
  };

  const handleAddCategory = () => {
    const newCategory = {
      id: `custom-${Date.now()}`,
      label: 'New Expense',
      annualAmount: 10000,
      startAge: retirementAge,
      endAge: null,
      inflationRate: 0.025,
      category: 'lifestyle',
    };
    addExpenseCategory(newCategory);
  };

  if (!isExpanded) {
    return (
      <div className="bg-white rounded-lg p-6 border border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Retirement Expenses</h3>
            <p className="text-sm text-gray-500 mt-1">
              Total annual spending at retirement: {formatCurrency(totalAtRetirement)}
            </p>
          </div>
          <button
            onClick={() => setIsExpanded(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Edit Expenses
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Edit Retirement Expenses</h3>
            <p className="text-sm text-gray-500 mt-1">
              Customize your spending categories and amounts
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs text-gray-500">Total at Age {retirementAge}</p>
              <p className="text-xl font-bold text-gray-900">{formatCurrency(totalAtRetirement)}</p>
            </div>
            <button
              onClick={() => setIsExpanded(false)}
              className="px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm"
            >
              Done
            </button>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200">
                <th className="pb-3 pr-4">Category</th>
                <th className="pb-3 pr-4 text-right">Annual Amount</th>
                <th className="pb-3 pr-4 text-center">Ages</th>
                <th className="pb-3 pr-4 text-right">Inflation</th>
                <th className="pb-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {categories.map((cat) => {
                const isActive = cat.startAge <= retirementAge && (!cat.endAge || cat.endAge >= retirementAge);
                return (
                  <tr key={cat.id} className={`group ${!isActive ? 'opacity-50' : ''}`}>
                    <td className="py-3 pr-4">
                      <input
                        type="text"
                        value={cat.label}
                        onChange={(e) => updateExpenseCategory(cat.id, { label: e.target.value })}
                        className="w-full px-2 py-1 text-sm bg-transparent border border-transparent hover:border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded"
                      />
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center justify-end">
                        <span className="mr-1 text-gray-400">$</span>
                        <input
                          type="number"
                          value={cat.annualAmount}
                          onChange={(e) => handleUpdateAmount(cat.id, e.target.value)}
                          className="w-28 px-2 py-1 text-sm text-right bg-transparent border border-transparent hover:border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded"
                        />
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center justify-center gap-1 text-sm">
                        <input
                          type="number"
                          value={cat.startAge}
                          onChange={(e) => handleUpdateAges(cat.id, 'startAge', e.target.value)}
                          min="40"
                          max="100"
                          className="w-12 px-1 py-0.5 text-center bg-transparent border border-transparent hover:border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded"
                        />
                        <span className="text-gray-400">→</span>
                        <input
                          type="number"
                          value={cat.endAge || ''}
                          onChange={(e) => handleUpdateAges(cat.id, 'endAge', e.target.value)}
                          placeholder="∞"
                          min="40"
                          max="100"
                          className="w-12 px-1 py-0.5 text-center bg-transparent border border-transparent hover:border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded"
                        />
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center justify-end">
                        <input
                          type="number"
                          value={(cat.inflationRate * 100).toFixed(1)}
                          onChange={(e) => handleUpdateInflation(cat.id, e.target.value)}
                          step="0.1"
                          min="0"
                          max="10"
                          className="w-16 px-2 py-1 text-sm text-right bg-transparent border border-transparent hover:border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded"
                        />
                        <span className="ml-1 text-gray-400">%</span>
                      </div>
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() => {
                          if (confirm(`Remove "${cat.label}"?`)) {
                            removeExpenseCategory(cat.id);
                          }
                        }}
                        className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 transition-opacity"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <button
          onClick={handleAddCategory}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          Add Category
        </button>

        {/* Quick presets */}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <p className="text-xs font-medium text-gray-500 mb-2">COMMON CATEGORIES</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <button
              onClick={() => handleAddCategory()}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50"
            >
              + Healthcare
            </button>
            <button
              onClick={() => handleAddCategory()}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50"
            >
              + Travel
            </button>
            <button
              onClick={() => handleAddCategory()}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50"
            >
              + Home Repairs
            </button>
            <button
              onClick={() => handleAddCategory()}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50"
            >
              + Charity
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}