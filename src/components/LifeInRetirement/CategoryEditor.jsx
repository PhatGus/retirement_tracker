/**
 * CategoryEditor — inline table editing for retirement expense categories.
 * Part of the new spending model: category-based spending floor with
 * independent inflation rates and start/end ages.
 */

import { useState } from 'react';
import { useGlobalPlan } from '../../store/GlobalPlanContext.jsx';
import { OWNER_PROFILE } from '../../data/accounts.js';
import { calculateFloorAtAge } from '../../utils/retirementExpenses.js';
import { formatCurrency, formatPercent } from '../../utils/formatters.js';

export default function CategoryEditor() {
  const {
    globalPlan,
    retirementAnnualExpenses,
    updateExpenseCategory,
    addExpenseCategory,
    removeExpenseCategory,
  } = useGlobalPlan();

  const categories = globalPlan.expenseCategories || [];
  const retirementAge = OWNER_PROFILE.retirementAge;

  // Local state for add category form
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState({
    label: '',
    annualAmount: '',
    startAge: retirementAge,
    endAge: '',
    inflationRate: '0.025',
    category: 'lifestyle',
  });

  const handleUpdateField = (categoryId, field, value) => {
    let parsed = value;

    // Parse numeric fields
    if (field === 'annualAmount') {
      parsed = parseFloat(value) || 0;
    } else if (field === 'startAge') {
      parsed = parseInt(value, 10) || retirementAge;
    } else if (field === 'endAge') {
      parsed = value === '' || value === null ? null : parseInt(value, 10) || null;
    } else if (field === 'inflationRate') {
      parsed = parseFloat(value) || 0;
    }

    updateExpenseCategory(categoryId, { [field]: parsed });
  };

  const handleAddCategory = () => {
    if (!newCategory.label || !newCategory.annualAmount) {
      return;
    }

    const category = {
      id: `custom-${Date.now()}`,
      label: newCategory.label,
      annualAmount: parseFloat(newCategory.annualAmount) || 0,
      startAge: parseInt(newCategory.startAge, 10) || retirementAge,
      endAge: newCategory.endAge === '' ? null : parseInt(newCategory.endAge, 10) || null,
      inflationRate: parseFloat(newCategory.inflationRate) || 0.025,
      category: newCategory.category,
    };

    addExpenseCategory(category);
    setIsAddingCategory(false);
    setNewCategory({
      label: '',
      annualAmount: '',
      startAge: retirementAge,
      endAge: '',
      inflationRate: '0.025',
      category: 'lifestyle',
    });
  };

  const handleCancelAdd = () => {
    setIsAddingCategory(false);
    setNewCategory({
      label: '',
      annualAmount: '',
      startAge: retirementAge,
      endAge: '',
      inflationRate: '0.025',
      category: 'lifestyle',
    });
  };

  const handleRemoveCategory = (categoryId) => {
    if (confirm('Remove this category? This cannot be undone.')) {
      removeExpenseCategory(categoryId);
    }
  };

  const getCategoryBadgeColor = (categoryType) => {
    const colors = {
      essential: 'bg-red-100 text-red-700',
      lifestyle: 'bg-blue-100 text-blue-700',
      education: 'bg-purple-100 text-purple-700',
      giving: 'bg-green-100 text-green-700',
      custom: 'bg-gray-100 text-gray-700',
    };
    return colors[categoryType] || colors.custom;
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Spending Floor — Category Editor</h3>
          <p className="text-sm text-gray-500 mt-1">
            Define your minimum spending needs. Each category has its own inflation rate.
          </p>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-500">Annual floor at {retirementAge}</div>
          <div className="text-2xl font-semibold text-gray-900">
            {formatCurrency(retirementAnnualExpenses)}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200">
              <th className="pb-3 pr-4">Category</th>
              <th className="pb-3 pr-4">Type</th>
              <th className="pb-3 pr-4 text-right">Annual Amount</th>
              <th className="pb-3 pr-4 text-center">Start Age</th>
              <th className="pb-3 pr-4 text-center">End Age</th>
              <th className="pb-3 pr-4 text-right">Inflation</th>
              <th className="pb-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {categories.map((cat) => (
              <tr key={cat.id} className="group hover:bg-gray-50">
                {/* Category Name */}
                <td className="py-3 pr-4">
                  <input
                    type="text"
                    value={cat.label}
                    onChange={(e) => handleUpdateField(cat.id, 'label', e.target.value)}
                    className="w-full px-2 py-1 text-sm text-gray-900 bg-transparent border border-transparent hover:border-gray-300 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded"
                  />
                </td>

                {/* Category Type Badge */}
                <td className="py-3 pr-4">
                  <select
                    value={cat.category}
                    onChange={(e) => handleUpdateField(cat.id, 'category', e.target.value)}
                    className={`px-2 py-1 text-xs font-medium rounded-full border-0 ${getCategoryBadgeColor(cat.category)}`}
                  >
                    <option value="essential">Essential</option>
                    <option value="lifestyle">Lifestyle</option>
                    <option value="education">Education</option>
                    <option value="giving">Giving</option>
                    <option value="custom">Custom</option>
                  </select>
                </td>

                {/* Annual Amount */}
                <td className="py-3 pr-4 text-right">
                  <input
                    type="number"
                    value={cat.annualAmount}
                    onChange={(e) => handleUpdateField(cat.id, 'annualAmount', e.target.value)}
                    className="w-full px-2 py-1 text-sm text-gray-900 text-right bg-transparent border border-transparent hover:border-gray-300 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded"
                    step="1000"
                  />
                </td>

                {/* Start Age */}
                <td className="py-3 pr-4 text-center">
                  <input
                    type="number"
                    value={cat.startAge}
                    onChange={(e) => handleUpdateField(cat.id, 'startAge', e.target.value)}
                    className="w-20 px-2 py-1 text-sm text-gray-900 text-center bg-transparent border border-transparent hover:border-gray-300 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded"
                    min={retirementAge}
                    max="100"
                  />
                </td>

                {/* End Age */}
                <td className="py-3 pr-4 text-center">
                  <input
                    type="number"
                    value={cat.endAge ?? ''}
                    onChange={(e) => handleUpdateField(cat.id, 'endAge', e.target.value)}
                    placeholder="None"
                    className="w-20 px-2 py-1 text-sm text-gray-900 text-center bg-transparent border border-transparent hover:border-gray-300 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded"
                    min={cat.startAge}
                    max="100"
                  />
                </td>

                {/* Inflation Rate */}
                <td className="py-3 pr-4 text-right">
                  <div className="flex items-center justify-end space-x-1">
                    <input
                      type="number"
                      value={(cat.inflationRate * 100).toFixed(2)}
                      onChange={(e) => handleUpdateField(cat.id, 'inflationRate', parseFloat(e.target.value) / 100)}
                      className="w-16 px-2 py-1 text-sm text-gray-900 text-right bg-transparent border border-transparent hover:border-gray-300 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded"
                      step="0.1"
                    />
                    <span className="text-sm text-gray-500">%</span>
                  </div>
                </td>

                {/* Actions */}
                <td className="py-3 text-right">
                  <button
                    onClick={() => handleRemoveCategory(cat.id)}
                    className="text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Remove category"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}

            {/* Add Category Row */}
            {isAddingCategory && (
              <tr className="bg-emerald-50">
                <td className="py-3 pr-4">
                  <input
                    type="text"
                    value={newCategory.label}
                    onChange={(e) => setNewCategory({ ...newCategory, label: e.target.value })}
                    placeholder="Category name"
                    className="w-full px-2 py-1 text-sm text-gray-900 border border-gray-300 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded"
                    autoFocus
                  />
                </td>
                <td className="py-3 pr-4">
                  <select
                    value={newCategory.category}
                    onChange={(e) => setNewCategory({ ...newCategory, category: e.target.value })}
                    className={`px-2 py-1 text-xs font-medium rounded-full border-0 ${getCategoryBadgeColor(newCategory.category)}`}
                  >
                    <option value="essential">Essential</option>
                    <option value="lifestyle">Lifestyle</option>
                    <option value="education">Education</option>
                    <option value="giving">Giving</option>
                    <option value="custom">Custom</option>
                  </select>
                </td>
                <td className="py-3 pr-4 text-right">
                  <input
                    type="number"
                    value={newCategory.annualAmount}
                    onChange={(e) => setNewCategory({ ...newCategory, annualAmount: e.target.value })}
                    placeholder="0"
                    className="w-full px-2 py-1 text-sm text-gray-900 text-right border border-gray-300 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded"
                    step="1000"
                  />
                </td>
                <td className="py-3 pr-4 text-center">
                  <input
                    type="number"
                    value={newCategory.startAge}
                    onChange={(e) => setNewCategory({ ...newCategory, startAge: e.target.value })}
                    className="w-20 px-2 py-1 text-sm text-gray-900 text-center border border-gray-300 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded"
                    min={retirementAge}
                    max="100"
                  />
                </td>
                <td className="py-3 pr-4 text-center">
                  <input
                    type="number"
                    value={newCategory.endAge}
                    onChange={(e) => setNewCategory({ ...newCategory, endAge: e.target.value })}
                    placeholder="None"
                    className="w-20 px-2 py-1 text-sm text-gray-900 text-center border border-gray-300 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded"
                    min={newCategory.startAge}
                    max="100"
                  />
                </td>
                <td className="py-3 pr-4 text-right">
                  <div className="flex items-center justify-end space-x-1">
                    <input
                      type="number"
                      value={parseFloat(newCategory.inflationRate) * 100}
                      onChange={(e) => setNewCategory({ ...newCategory, inflationRate: (parseFloat(e.target.value) / 100).toString() })}
                      className="w-16 px-2 py-1 text-sm text-gray-900 text-right border border-gray-300 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded"
                      step="0.1"
                    />
                    <span className="text-sm text-gray-500">%</span>
                  </div>
                </td>
                <td className="py-3 text-right space-x-2">
                  <button
                    onClick={handleAddCategory}
                    className="text-emerald-600 hover:text-emerald-700 font-medium text-sm"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleCancelAdd}
                    className="text-gray-500 hover:text-gray-700 font-medium text-sm"
                  >
                    Cancel
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Category Button */}
      {!isAddingCategory && (
        <div className="mt-4">
          <button
            onClick={() => setIsAddingCategory(true)}
            className="flex items-center space-x-2 text-emerald-600 hover:text-emerald-700 font-medium text-sm"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>Add Category</span>
          </button>
        </div>
      )}
    </div>
  );
}
