import { formatCurrency, safeNum } from '../../utils/formatters.js';
import {
  computeBonusNet,
  computeBonusSpend,
  computeMonthlySpend,
  computeAnnualInvestment,
  computeAnnualSpend,
} from '../../utils/paycheckPlan.js';
import { BONUS_TAX_RATE_OPTIONS } from '../../data/spendingFreedomConfig.js';
import AllocationTable from './AllocationTable.jsx';

/**
 * V3 PaycheckLevers: Global plan integration.
 *
 * Reads projection drivers from globalPlan, display-only values from displayState.
 * Writes projection drivers to onContributionChange (live updates to global store).
 * Writes display values to onDisplayStateChange (local UI state only).
 *
 * @param {{
 *   globalPlan: { contributions: { monthlyInvested: number, bonusInvested: number } },
 *   displayState: {
 *     monthlyPostExpenseSurplus: number,
 *     bonusGross: number,
 *     bonusTaxRate: number,
 *     monthlyAllocations: Array,
 *     bonusAllocations: Array,
 *   },
 *   onContributionChange: (updates: object) => void,
 *   onDisplayStateChange: (updates: object) => void,
 * }} props
 */
export default function PaycheckLevers({ globalPlan, displayState, onContributionChange, onDisplayStateChange }) {
  const { monthlyInvested, bonusInvested } = globalPlan.contributions;
  const {
    monthlyPostExpenseSurplus,
    bonusGross,
    bonusTaxRate,
    monthlyAllocations = [],
    bonusAllocations = [],
  } = displayState;

  // Update projection drivers (writes to global store)
  const updateMonthlyInvested = (val) => onContributionChange({ monthlyInvested: val });
  const updateBonusInvested = (val) => onContributionChange({ bonusInvested: val });

  // Update display-only values (writes to local state)
  const updateDisplayState = (updates) => onDisplayStateChange(updates);

  const bonusNet = computeBonusNet(bonusGross, bonusTaxRate);
  const bonusSpend = computeBonusSpend(bonusGross, bonusTaxRate, bonusInvested);
  const monthlySpend = computeMonthlySpend(monthlyPostExpenseSurplus, monthlyInvested);

  // Combine for summary calculations
  const combinedPlan = {
    monthlyInvested,
    bonusInvested,
    monthlyPostExpenseSurplus,
    bonusGross,
    bonusTaxRate,
  };
  const annualInvested = computeAnnualInvestment(combinedPlan);
  const annualSpend = computeAnnualSpend(combinedPlan);

  return (
    <section
      aria-label="Paycheck levers"
      className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-6"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Income Allocation</h3>
        <span className="text-xs text-gray-400">Ground truth: surplus after all expenses</span>
      </div>

      {/* Monthly Surplus Section */}
      <div className="bg-gray-50 rounded-xl p-4 space-y-3">
        <div>
          <label htmlFor="monthly-surplus" className="text-sm font-medium text-gray-700 block mb-1">
            Post-expense monthly surplus
          </label>
          <input
            id="monthly-surplus"
            type="number"
            value={monthlyPostExpenseSurplus}
            onChange={(e) => updateDisplayState({ monthlyPostExpenseSurplus: safeNum(e.target.value) })}
            step={100}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
          />
        </div>

        <div>
          <label htmlFor="monthly-invest" className="text-sm font-medium text-gray-700 block mb-2">
            Monthly invested: {formatCurrency(monthlyInvested)}
          </label>
          <input
            id="monthly-invest"
            type="range"
            min={0}
            max={monthlyPostExpenseSurplus}
            step={100}
            value={monthlyInvested}
            onChange={(e) => updateMonthlyInvested(safeNum(e.target.value))}
            className="w-full h-2 bg-emerald-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>$0</span>
            <span>{formatCurrency(monthlyPostExpenseSurplus)} available</span>
          </div>
        </div>

        <div className="pt-2 border-t border-gray-200">
          <p className="text-sm text-gray-600">
            Monthly spend: <strong>{formatCurrency(monthlySpend)}</strong>
          </p>
        </div>

        <AllocationTable
          title="Monthly Allocations"
          allocations={monthlyAllocations}
          availableSpend={monthlySpend}
          onChange={(updated) => updateDisplayState({ monthlyAllocations: updated })}
          testIdPrefix="monthly-alloc"
        />
      </div>

      {/* Annual Bonus Section */}
      <div className="bg-gray-50 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="bonus-gross" className="text-sm font-medium text-gray-700 block mb-1">
              Annual bonus (gross)
            </label>
            <input
              id="bonus-gross"
              type="number"
              value={bonusGross}
              onChange={(e) => updateDisplayState({ bonusGross: safeNum(e.target.value) })}
              step={5000}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          <div>
            <label htmlFor="bonus-tax" className="text-sm font-medium text-gray-700 block mb-1">
              Bonus tax rate
            </label>
            <select
              id="bonus-tax"
              value={bonusTaxRate}
              onChange={(e) => updateDisplayState({ bonusTaxRate: safeNum(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              {BONUS_TAX_RATE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} — {opt.description}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-sm text-gray-600">
          Net after tax: <strong>{formatCurrency(bonusNet)}</strong>
        </div>

        <div>
          <label htmlFor="bonus-invest" className="text-sm font-medium text-gray-700 block mb-2">
            Bonus invested: {formatCurrency(bonusInvested)}
          </label>
          <input
            id="bonus-invest"
            data-testid="bonus-invest-lever-input"
            type="range"
            min={0}
            max={bonusNet}
            step={1000}
            value={bonusInvested}
            onChange={(e) => updateBonusInvested(safeNum(e.target.value))}
            className="w-full h-2 bg-emerald-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>$0</span>
            <span>{formatCurrency(bonusNet)} net available</span>
          </div>
        </div>

        <div className="pt-2 border-t border-gray-200">
          <p className="text-sm text-gray-600">
            Bonus spend: <strong>{formatCurrency(bonusSpend)}</strong>
          </p>
        </div>

        <AllocationTable
          title="Bonus Allocations"
          allocations={bonusAllocations}
          availableSpend={bonusSpend}
          onChange={(updated) => updateDisplayState({ bonusAllocations: updated })}
          testIdPrefix="bonus-alloc"
        />
      </div>

      {/* Summary Readout */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2 text-sm">
        <p className="font-semibold text-blue-900">Summary</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-blue-800">
          <span>Total annual invested:</span>
          <span className="font-bold tabular-nums">{formatCurrency(annualInvested)}</span>
          <span>Total annual spend:</span>
          <span className="font-bold tabular-nums">{formatCurrency(annualSpend)}</span>
        </div>
      </div>
    </section>
  );
}
