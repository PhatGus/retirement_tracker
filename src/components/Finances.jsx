/**
 * Consolidated Finances View
 * Combines Holdings, Screener, and Roth Ladder into one organized section
 */

import { useState } from 'react';
import Holdings from './Holdings.jsx';
import Screener from './Screener.jsx';
import RothLadder from './RothLadder.jsx';
import AccountsTable from './AccountsTable.jsx';
import { useGlobalPlan } from '../store/GlobalPlanContext.jsx';
import { OWNER_PROFILE } from '../data/accounts.js';
import { RETURN_RATE_OPTIONS } from '../data/spendingFreedomConfig.js';
import { accessibleWeightedReturnRate } from '../utils/paycheckPlan.js';

const SUB_TABS = [
  { id: 'accounts', label: 'Accounts Overview', icon: '💼' },
  { id: 'holdings', label: 'Holdings', icon: '📊' },
  { id: 'screener', label: 'Stock Screener', icon: '🔍' },
  { id: 'roth', label: 'Roth Ladder', icon: '🪜' },
];

function SubTabBar({ active, onChange }) {
  return (
    <div className="flex gap-1 border-b border-gray-200 mb-6">
      {SUB_TABS.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors flex items-center gap-2 ${
            active === tab.id
              ? 'bg-white border border-b-white border-gray-200 text-gray-900 -mb-px'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
          }`}
        >
          <span className="text-base">{tab.icon}</span>
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export default function Finances({ accounts }) {
  const [activeSubTab, setActiveSubTab] = useState('accounts');
  const { globalPlan } = useGlobalPlan();

  // Calculate return rate for projections (for AccountsTable)
  const actualReturnRate = accessibleWeightedReturnRate(accounts);
  const returnRateOptions = {
    actual: {
      key: 'actual',
      label: `${(actualReturnRate * 100).toFixed(1)}% (actual)`,
      value: actualReturnRate
    },
    ...RETURN_RATE_OPTIONS,
  };
  const projectionReturnRate = returnRateOptions[globalPlan.assumptions?.returnRateKey]?.value ?? actualReturnRate;

  const bonusProjectionParams = {
    monthlyInvested: globalPlan.contributions.monthlyInvested,
    bonusInvested: globalPlan.contributions.bonusInvested,
    bonusMonth: globalPlan.contributions.bonusMonth,
    redirectEndDate: globalPlan.contributions.redirectEndDate,
    returnRate: projectionReturnRate,
    asOfDate: new Date(),
    dob: OWNER_PROFILE.dob,
  };

  return (
    <div className="space-y-6">
      {/* Header with total value */}
      <div className="bg-white rounded-lg p-6 border border-gray-200">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Investment Accounts & Analysis</h2>
            <p className="text-gray-500 mt-1">Manage accounts, analyze holdings, and plan tax strategies</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Total Portfolio Value</p>
            <p className="text-2xl font-bold text-gray-900">
              ${accounts.reduce((sum, acc) => sum + acc.value, 0).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <SubTabBar active={activeSubTab} onChange={setActiveSubTab} />

      {/* Content based on active sub-tab */}
      <div>
        {activeSubTab === 'accounts' && (
          <div className="space-y-4">
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <h3 className="text-sm font-semibold text-blue-900 mb-1">Account Access Rules</h3>
              <p className="text-sm text-blue-700">
                Retirement accounts (IRAs, 401k) have a 10% penalty before age 59.5.
                Taxable brokerage and crypto accounts are accessible anytime.
                HSA can be used for medical expenses anytime, general use at 65.
              </p>
            </div>
            <AccountsTable
              accounts={accounts}
              retirementAge={OWNER_PROFILE.retirementAge}
              bonusProjectionParams={bonusProjectionParams}
            />
          </div>
        )}

        {activeSubTab === 'holdings' && (
          <div>
            <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 mb-1">Portfolio Holdings</h3>
              <p className="text-sm text-gray-600">
                View your individual stock and ETF positions across all accounts.
                Data syncs from the Holdings tab in your Google Sheet.
              </p>
            </div>
            <Holdings />
          </div>
        )}

        {activeSubTab === 'screener' && (
          <div>
            <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 mb-1">Stock Screener</h3>
              <p className="text-sm text-gray-600">
                Screen stocks based on P/E ratio, market cap, and other fundamental metrics.
                Find investment opportunities that match your criteria.
              </p>
            </div>
            <Screener />
          </div>
        )}

        {activeSubTab === 'roth' && (
          <div>
            <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 mb-1">Roth Conversion Ladder</h3>
              <p className="text-sm text-gray-600">
                Plan your Traditional to Roth IRA conversions for tax-free access in retirement.
                Each conversion has a 5-year seasoning period before penalty-free withdrawal.
              </p>
            </div>
            <RothLadder accounts={accounts} />
          </div>
        )}
      </div>

      {/* Quick Stats Footer */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Accessible Now</p>
          <p className="text-lg font-bold text-gray-900">
            ${accounts
              .filter(acc => ['Taxable Brokerage', 'Crypto', 'Options'].includes(acc.type))
              .reduce((sum, acc) => sum + acc.value, 0)
              .toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Locked Until 59.5</p>
          <p className="text-lg font-bold text-gray-900">
            ${accounts
              .filter(acc => ['Roth IRA', 'Traditional IRA', '401k'].includes(acc.type))
              .reduce((sum, acc) => sum + acc.value, 0)
              .toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </p>
        </div>
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Medical/Age 65</p>
          <p className="text-lg font-bold text-gray-900">
            ${accounts
              .filter(acc => acc.type === 'HSA')
              .reduce((sum, acc) => sum + acc.value, 0)
              .toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>
    </div>
  );
}