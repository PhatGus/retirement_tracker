/**
 * Giving Budget — manage annual charitable giving as a life event.
 * Shows impact on portfolio and legacy.
 */

import { useState } from 'react';
import { formatCurrency } from '../../utils/formatters.js';
import { createLifeEvent, calculateEventTotalCost, EVENT_CATEGORIES } from '../../data/lifeEvents.js';

/**
 * @param {{
 *   events: Array<{
 *     id: string,
 *     label: string,
 *     icon: string,
 *     annualCost: number,
 *     startAge: number,
 *     endAge: number | null,
 *     category: string,
 *   }>,
 *   onAddGivingEvent: (event: object) => void,
 *   onRemoveEvent: (eventId: string) => void,
 * }} props
 */
export default function GivingBudget({ events, onAddGivingEvent, onRemoveEvent }) {
  const [annualAmount, setAnnualAmount] = useState(25000);
  const [startAge, setStartAge] = useState(60);

  const givingEvents = events.filter((e) => e.category === EVENT_CATEGORIES.GIVING);
  const totalGiving = givingEvents.reduce((sum, e) => calculateEventTotalCost(e, 50, 90), 0);

  const handleAddGiving = () => {
    const newGiving = createLifeEvent('custom', {
      label: `Annual Giving ($${(annualAmount / 1000).toFixed(0)}K/yr)`,
      icon: '💝',
      annualCost: annualAmount,
      oneTimeCost: 0,
      startAge,
      endAge: null, // Ongoing
      category: EVENT_CATEGORIES.GIVING,
    });

    onAddGivingEvent(newGiving);
    // Reset form
    setAnnualAmount(25000);
    setStartAge(60);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="mb-4">
        <h3 className="font-semibold text-gray-900">Annual Giving Budget</h3>
        <p className="text-xs text-gray-400 mt-0.5">
          Charitable giving and major gifts as recurring events
        </p>
      </div>

      {/* Current Giving Events */}
      {givingEvents.length > 0 && (
        <div className="mb-6">
          <p className="text-sm font-medium text-gray-700 mb-2">Active Giving:</p>
          <div className="space-y-2">
            {givingEvents.map((event) => (
              <div
                key={event.id}
                className="flex items-center justify-between p-3 bg-purple-50 border border-purple-200 rounded-lg"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xl">{event.icon}</span>
                  <div>
                    <p className="font-medium text-gray-900">{event.label}</p>
                    <p className="text-xs text-gray-500">
                      {formatCurrency(event.annualCost)}/yr starting age {event.startAge}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onRemoveEvent(event.id)}
                  className="px-3 py-1 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
            <p className="text-sm text-purple-900">
              <strong>Total giving (ages 50–90):</strong> {formatCurrency(totalGiving)}
            </p>
          </div>
        </div>
      )}

      {/* Add New Giving */}
      <div className="border border-gray-200 rounded-lg p-4">
        <p className="text-sm font-medium text-gray-700 mb-3">Add New Giving Event:</p>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Annual Amount</label>
            <input
              type="number"
              min={0}
              step={1000}
              value={annualAmount}
              onChange={(e) => setAnnualAmount(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">Start Age</label>
            <input
              type="number"
              min={50}
              max={90}
              value={startAge}
              onChange={(e) => setStartAge(parseInt(e.target.value, 10) || 60)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        <button
          onClick={handleAddGiving}
          disabled={annualAmount <= 0}
          className="w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium rounded-lg"
        >
          Add Giving Event
        </button>
      </div>

      {/* Info */}
      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-xs text-blue-900">
          <strong>Tax note:</strong> Charitable giving can reduce your taxable income.
          For DAF (Donor-Advised Fund) contributions, you get an immediate tax deduction
          in the year of contribution while distributing grants over time.
        </p>
      </div>
    </div>
  );
}
