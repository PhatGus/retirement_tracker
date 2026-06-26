/**
 * Return Rate Manager
 * Allows customization of return rates per account and over time
 */

import { useState, useMemo } from 'react';
import { useGlobalPlan } from '../store/GlobalPlanContext.jsx';
import { OWNER_PROFILE } from '../data/accounts.js';
import { formatPercent } from '../utils/formatters.js';

const RETIREMENT_YEAR = new Date(OWNER_PROFILE.dob).getFullYear() + OWNER_PROFILE.retirementAge;
const CURRENT_YEAR = new Date().getFullYear();

// Default glide path - becomes more conservative over time
const DEFAULT_GLIDE_PATH = [
  { yearsToRetirement: 20, stockAllocation: 0.90, returnRate: 0.12 },
  { yearsToRetirement: 15, stockAllocation: 0.80, returnRate: 0.11 },
  { yearsToRetirement: 10, stockAllocation: 0.70, returnRate: 0.10 },
  { yearsToRetirement: 5,  stockAllocation: 0.60, returnRate: 0.09 },
  { yearsToRetirement: 0,  stockAllocation: 0.50, returnRate: 0.08 },
  { yearsToRetirement: -5, stockAllocation: 0.40, returnRate: 0.07 },
  { yearsToRetirement: -10, stockAllocation: 0.30, returnRate: 0.06 },
];

export default function ReturnRateManager({ accounts, onUpdate }) {
  const { globalPlan, updateAssumptions } = useGlobalPlan();
  const [isExpanded, setIsExpanded] = useState(false);
  const [useGlidePath, setUseGlidePath] = useState(globalPlan.assumptions?.useGlidePath || false);
  const [customReturnRates, setCustomReturnRates] = useState(globalPlan.assumptions?.customReturnRates || {});
  const [returnStrategy, setReturnStrategy] = useState(globalPlan.assumptions?.returnStrategy || 'fixed'); // 'fixed' | 'glide' | 'custom'

  const yearsToRetirement = RETIREMENT_YEAR - CURRENT_YEAR;

  // Calculate current glide path position
  const currentGlidePosition = useMemo(() => {
    if (!useGlidePath) return null;

    const sortedPath = [...DEFAULT_GLIDE_PATH].sort((a, b) => b.yearsToRetirement - a.yearsToRetirement);

    for (let i = 0; i < sortedPath.length - 1; i++) {
      if (yearsToRetirement <= sortedPath[i].yearsToRetirement &&
          yearsToRetirement > sortedPath[i + 1].yearsToRetirement) {
        // Interpolate between two points
        const upper = sortedPath[i];
        const lower = sortedPath[i + 1];
        const ratio = (yearsToRetirement - lower.yearsToRetirement) /
                     (upper.yearsToRetirement - lower.yearsToRetirement);

        return {
          stockAllocation: lower.stockAllocation + ratio * (upper.stockAllocation - lower.stockAllocation),
          returnRate: lower.returnRate + ratio * (upper.returnRate - lower.returnRate),
        };
      }
    }

    // If beyond the range, use the closest endpoint
    if (yearsToRetirement > sortedPath[0].yearsToRetirement) {
      return sortedPath[0];
    }
    return sortedPath[sortedPath.length - 1];
  }, [yearsToRetirement, useGlidePath]);

  const handleAccountReturnChange = (accountName, value) => {
    const rate = parseFloat(value) / 100 || 0;
    const updated = { ...customReturnRates, [accountName]: rate };
    setCustomReturnRates(updated);
    updateAssumptions({ customReturnRates: updated });
    if (onUpdate) {
      onUpdate(updated);
    }
  };

  const handleStrategyChange = (strategy) => {
    setReturnStrategy(strategy);
    setUseGlidePath(strategy === 'glide');
    updateAssumptions({
      returnStrategy: strategy,
      useGlidePath: strategy === 'glide'
    });
  };

  const getEffectiveReturnRate = (account) => {
    if (returnStrategy === 'custom' && customReturnRates[account.name]) {
      return customReturnRates[account.name];
    }
    if (returnStrategy === 'glide' && currentGlidePosition) {
      return currentGlidePosition.returnRate;
    }
    return account.returnRate;
  };

  if (!isExpanded) {
    return (
      <div className="bg-white rounded-lg p-6 border border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Return Rate Assumptions</h3>
            <p className="text-sm text-gray-500 mt-1">
              {returnStrategy === 'fixed' && 'Using historical return rates for each account'}
              {returnStrategy === 'glide' && `Glide path: ${formatPercent(currentGlidePosition?.returnRate || 0.10)} target return`}
              {returnStrategy === 'custom' && 'Using custom return rates per account'}
            </p>
          </div>
          <button
            onClick={() => setIsExpanded(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Customize Returns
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
            <h3 className="text-lg font-semibold text-gray-900">Customize Return Assumptions</h3>
            <p className="text-sm text-gray-500 mt-1">
              Adjust how conservative or aggressive your projections should be
            </p>
          </div>
          <button
            onClick={() => setIsExpanded(false)}
            className="px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm"
          >
            Done
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Strategy Selection */}
        <div>
          <p className="text-sm font-medium text-gray-700 mb-3">Return Strategy</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              onClick={() => handleStrategyChange('fixed')}
              className={`p-4 rounded-lg border-2 transition-colors ${
                returnStrategy === 'fixed'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="font-medium text-gray-900">Fixed Returns</div>
              <div className="text-xs text-gray-500 mt-1">Use historical averages</div>
            </button>

            <button
              onClick={() => handleStrategyChange('glide')}
              className={`p-4 rounded-lg border-2 transition-colors ${
                returnStrategy === 'glide'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="font-medium text-gray-900">Conservative Glide Path</div>
              <div className="text-xs text-gray-500 mt-1">Reduce risk over time</div>
            </button>

            <button
              onClick={() => handleStrategyChange('custom')}
              className={`p-4 rounded-lg border-2 transition-colors ${
                returnStrategy === 'custom'
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="font-medium text-gray-900">Custom Per Account</div>
              <div className="text-xs text-gray-500 mt-1">Set individual rates</div>
            </button>
          </div>
        </div>

        {/* Glide Path Visualization */}
        {returnStrategy === 'glide' && (
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="text-sm font-semibold text-blue-900 mb-3">Conservative Glide Path</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Current Position ({yearsToRetirement} years to retirement)</span>
                <span className="font-semibold text-blue-900">
                  {formatPercent(currentGlidePosition?.returnRate || 0.10)} expected return
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Stock Allocation</span>
                <span className="font-semibold text-blue-900">
                  {formatPercent(currentGlidePosition?.stockAllocation || 0.60)}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-blue-200">
              <p className="text-xs text-blue-700 mb-2">Path Overview:</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {DEFAULT_GLIDE_PATH.filter((_, i) => i % 2 === 0).map(point => (
                  <div key={point.yearsToRetirement} className="flex justify-between">
                    <span className="text-gray-600">
                      {point.yearsToRetirement > 0 ? `${point.yearsToRetirement}y before` :
                       point.yearsToRetirement < 0 ? `${Math.abs(point.yearsToRetirement)}y after` :
                       'At retirement'}
                    </span>
                    <span className="font-medium">{formatPercent(point.returnRate)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Custom Return Rates Table */}
        {returnStrategy === 'custom' && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-3">Set Return Rate Per Account</p>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200">
                    <th className="pb-3 pr-4">Account</th>
                    <th className="pb-3 pr-4 text-right">Current Value</th>
                    <th className="pb-3 pr-4 text-right">Historical Return</th>
                    <th className="pb-3 pr-4 text-right">Custom Return</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {accounts.map((account) => (
                    <tr key={account.name} className="group hover:bg-gray-50">
                      <td className="py-3 pr-4">
                        <div>
                          <div className="font-medium text-gray-900">{account.name}</div>
                          <div className="text-xs text-gray-500">{account.type}</div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-right text-sm text-gray-600">
                        ${account.value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                      </td>
                      <td className="py-3 pr-4 text-right text-sm text-gray-600">
                        {formatPercent(account.returnRate)}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center justify-end">
                          <input
                            type="number"
                            value={(customReturnRates[account.name] || account.returnRate) * 100}
                            onChange={(e) => handleAccountReturnChange(account.name, e.target.value)}
                            step="0.5"
                            min="0"
                            max="30"
                            className="w-20 px-2 py-1 text-sm text-right bg-transparent border border-transparent hover:border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded"
                          />
                          <span className="ml-1 text-gray-400">%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Quick Presets */}
        <div className="p-4 bg-gray-50 rounded-lg">
          <p className="text-xs font-medium text-gray-500 mb-2">QUICK ADJUSTMENTS</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <button
              onClick={() => {
                const conservative = {};
                accounts.forEach(acc => {
                  conservative[acc.name] = Math.max(0.06, acc.returnRate * 0.7);
                });
                setCustomReturnRates(conservative);
                setReturnStrategy('custom');
                updateAssumptions({ customReturnRates: conservative, returnStrategy: 'custom' });
              }}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50"
            >
              Conservative (-30%)
            </button>
            <button
              onClick={() => {
                const moderate = {};
                accounts.forEach(acc => {
                  moderate[acc.name] = acc.returnRate * 0.85;
                });
                setCustomReturnRates(moderate);
                setReturnStrategy('custom');
                updateAssumptions({ customReturnRates: moderate, returnStrategy: 'custom' });
              }}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50"
            >
              Moderate (-15%)
            </button>
            <button
              onClick={() => {
                setCustomReturnRates({});
                setReturnStrategy('fixed');
                updateAssumptions({ customReturnRates: {}, returnStrategy: 'fixed' });
              }}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50"
            >
              Historical
            </button>
            <button
              onClick={() => {
                const optimistic = {};
                accounts.forEach(acc => {
                  optimistic[acc.name] = Math.min(0.20, acc.returnRate * 1.15);
                });
                setCustomReturnRates(optimistic);
                setReturnStrategy('custom');
                updateAssumptions({ customReturnRates: optimistic, returnStrategy: 'custom' });
              }}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded text-xs hover:bg-gray-50"
            >
              Optimistic (+15%)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}