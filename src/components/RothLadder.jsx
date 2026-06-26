import { useState, useMemo } from 'react';
import { formatCurrency, formatPercent } from '../utils/formatters.js';
import { OWNER_PROFILE } from '../data/accounts.js';
import { useGlobalPlan } from '../store/GlobalPlanContext.jsx';
import { ageAt } from '../utils/paycheckPlan.js';
import {
  CONVERSION_STRATEGIES,
  CONVERSION_PHASES,
  generateConversionPlan,
  lifetimeTaxSavings,
  getRecommendationSummary,
} from '../utils/rothConversion.js';

const BIRTH_YEAR = new Date(OWNER_PROFILE.dob).getFullYear();
const PHASE_COLORS = {
  [CONVERSION_PHASES.WORKING]: { bg: 'bg-gray-100', border: 'border-gray-300', text: 'text-gray-700' },
  [CONVERSION_PHASES.BRIDGE]: { bg: 'bg-emerald-50', border: 'border-emerald-300', text: 'text-emerald-800' },
  [CONVERSION_PHASES.PRE_RMD]: { bg: 'bg-amber-50', border: 'border-amber-300', text: 'text-amber-800' },
  [CONVERSION_PHASES.RMD]: { bg: 'bg-red-50', border: 'border-red-300', text: 'text-red-800' },
};

/**
 * Recommendation Banner
 */
function RecommendationBanner({ summary, strategy, onStrategyChange }) {
  const { phase, message, callToAction, stats } = summary;

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-2xl p-6">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">💡</span>
            <h3 className="text-lg font-semibold text-gray-900">RECOMMENDATION</h3>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed">{message}</p>
        </div>
      </div>

      {callToAction && (
        <div className="bg-white rounded-lg border border-blue-200 px-4 py-3 mb-4">
          <p className="text-sm font-semibold text-blue-900">{callToAction}</p>
          {stats.lifetimeSavings && (
            <p className="text-xs text-blue-700 mt-1">
              Projected lifetime tax savings vs. no conversion: ~{formatCurrency(stats.lifetimeSavings)}
            </p>
          )}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={() => onStrategyChange(CONVERSION_STRATEGIES.AGGRESSIVE)}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            strategy === CONVERSION_STRATEGIES.AGGRESSIVE
              ? 'bg-emerald-600 text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Aggressive: fill 22% bracket
        </button>
        <button
          onClick={() => onStrategyChange(CONVERSION_STRATEGIES.CONSERVATIVE)}
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            strategy === CONVERSION_STRATEGIES.CONSERVATIVE
              ? 'bg-emerald-600 text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Conservative: fill 12% bracket
        </button>
      </div>
    </div>
  );
}

/**
 * Three-Phase Timeline Visual
 */
function PhaseTimeline({ currentAge, retirementAge }) {
  const phases = [
    { phase: CONVERSION_PHASES.WORKING, label: 'Hold', ageRange: `${currentAge}-${retirementAge - 1}`, rate: '~30.6%' },
    { phase: CONVERSION_PHASES.BRIDGE, label: 'Convert Aggressively', ageRange: `${retirementAge}-59`, rate: '~22%' },
    { phase: CONVERSION_PHASES.PRE_RMD, label: 'Convert Remainder', ageRange: '60-72', rate: '~24%' },
    { phase: CONVERSION_PHASES.RMD, label: 'RMDs Begin', ageRange: '73+', rate: '—' },
  ];

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Three-Phase Conversion Strategy</h3>
      <div className="space-y-3">
        {phases.map(({ phase, label, ageRange, rate }) => {
          const colors = PHASE_COLORS[phase];
          return (
            <div
              key={phase}
              className={`flex items-center justify-between ${colors.bg} ${colors.border} border rounded-lg px-4 py-3`}
            >
              <div className="flex items-center gap-3">
                <span className={`text-xs font-medium ${colors.text} uppercase tracking-wide`}>
                  Ages {ageRange}
                </span>
                <span className="text-sm font-semibold text-gray-900">{label}</span>
              </div>
              <span className={`text-sm font-medium ${colors.text}`}>{rate} marginal</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Year-by-Year Conversion Table
 */
function ConversionTable({ plan }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 overflow-hidden">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Year-by-Year Conversion Plan</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b-2 border-gray-200 text-left">
              <th className="px-3 py-2 font-semibold text-gray-600 text-xs uppercase">Age</th>
              <th className="px-3 py-2 font-semibold text-gray-600 text-xs uppercase">Year</th>
              <th className="px-3 py-2 font-semibold text-gray-600 text-xs uppercase">Phase</th>
              <th className="px-3 py-2 font-semibold text-gray-600 text-xs uppercase text-right">Recommended</th>
              <th className="px-3 py-2 font-semibold text-gray-600 text-xs uppercase text-center">Fed Rate</th>
              <th className="px-3 py-2 font-semibold text-gray-600 text-xs uppercase text-right">Trad Balance</th>
              <th className="px-3 py-2 font-semibold text-gray-600 text-xs uppercase text-right">Tax Owed</th>
            </tr>
          </thead>
          <tbody>
            {plan.map((row) => {
              const colors = PHASE_COLORS[row.phase];
              const isKeyAge = row.age % 5 === 0 || [50, 59, 60, 70, 73].includes(row.age);
              return (
                <tr
                  key={row.age}
                  className={`border-b border-gray-100 hover:bg-gray-50 ${isKeyAge ? 'font-medium' : ''}`}
                >
                  <td className="px-3 py-2 text-gray-900">{row.age}</td>
                  <td className="px-3 py-2 text-gray-600">{row.year}</td>
                  <td className="px-3 py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${colors.bg} ${colors.text}`}>
                      {row.phase}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-gray-900">
                    {row.recommended > 0 ? formatCurrency(row.recommended) : '—'}
                  </td>
                  <td className="px-3 py-2 text-center text-gray-600">{formatPercent(row.marginalRate)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-gray-600">
                    {formatCurrency(row.traditionalBalance)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-gray-600">
                    {row.taxOnConversion > 0 ? formatCurrency(row.taxOnConversion) : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Lifetime Tax Savings Summary
 */
function TaxSavingsSummary({ savings }) {
  return (
    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border-2 border-emerald-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Lifetime Tax Impact Analysis</h3>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Without Conversions</p>
          <p className="text-sm text-gray-700 mb-2">
            Traditional balance at 73: {formatCurrency(savings.withoutConversion.balanceAtRMD)}
          </p>
          <p className="text-lg font-bold text-red-700">
            Est. tax: {formatCurrency(savings.withoutConversion.estimatedTax)}
          </p>
          <p className="text-xs text-gray-500 mt-1">Taxed at 32% RMD rate</p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">With Conversions</p>
          <p className="text-sm text-gray-700 mb-2">
            Conversion tax paid: {formatCurrency(savings.withConversion.cumulativeTax)}
          </p>
          <p className="text-lg font-bold text-emerald-700">
            Total tax: {formatCurrency(savings.withConversion.totalTax)}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Remaining: {formatCurrency(savings.withConversion.remainingBalance)}
          </p>
        </div>
      </div>

      <div className="mt-4 bg-emerald-600 text-white rounded-lg p-4 text-center">
        <p className="text-xs font-medium uppercase tracking-wide mb-1">Lifetime Tax Savings</p>
        <p className="text-3xl font-bold">{formatCurrency(savings.savings)}</p>
      </div>
    </div>
  );
}

/**
 * Main Roth Ladder Component
 */
export default function RothLadder({ accounts }) {
  const { globalPlan, retirementAnnualExpenses } = useGlobalPlan();
  const [strategy, setStrategy] = useState(CONVERSION_STRATEGIES.AGGRESSIVE);

  const currentAge = useMemo(() => ageAt(OWNER_PROFILE.dob, new Date()), []);
  const retirementAge = OWNER_PROFILE.retirementAge;

  // Calculate traditional IRA/401k balance
  const traditionalBalance = useMemo(() => {
    return accounts
      .filter((a) => ['Traditional IRA', '401k'].includes(a.type))
      .reduce((sum, a) => sum + a.value, 0);
  }, [accounts]);

  // Generate conversion plan
  const conversionPlan = useMemo(() => {
    return generateConversionPlan({
      currentAge,
      dob: OWNER_PROFILE.dob,
      retirementAge,
      traditionalBalance,
      returnRate: globalPlan.assumptions.returnRateKey === 'actual' ? 0.15 : 0.10, // Simplified
      retirementExpenses: retirementAnnualExpenses,
      ssIncomeAt70: 80_000, // TODO: Pull from scenario inputs
      strategy,
    });
  }, [currentAge, retirementAge, traditionalBalance, retirementAnnualExpenses, strategy, globalPlan.assumptions.returnRateKey]);

  // Calculate lifetime savings
  const savings = useMemo(() => {
    return lifetimeTaxSavings({
      conversionPlan,
      traditionalBalance,
      returnRate: 0.15,
      rmdRate: 0.32,
    });
  }, [conversionPlan, traditionalBalance]);

  // Generate recommendation summary
  const summary = useMemo(() => {
    const bridgeYears = 60 - retirementAge;
    const bridgeAnnual = conversionPlan.find((y) => y.age === retirementAge)?.recommended ?? 0;

    return getRecommendationSummary({
      currentAge,
      retirementAge,
      grossIncome: 340_000, // $225K salary + $115K bonus
      strategy,
      bridgeYears,
      annualConversion: bridgeAnnual,
      lifetimeSavings: savings.savings,
    });
  }, [currentAge, retirementAge, strategy, conversionPlan, savings.savings]);

  return (
    <div className="space-y-6">
      <RecommendationBanner summary={summary} strategy={strategy} onStrategyChange={setStrategy} />
      <PhaseTimeline currentAge={currentAge} retirementAge={retirementAge} />
      <TaxSavingsSummary savings={savings} />
      <ConversionTable plan={conversionPlan} />

      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800 space-y-2">
        <p>
          <strong>Delaware state tax note:</strong> Delaware retirement income may qualify for exclusions.
          State tax modeling is not included — consult a tax advisor for DE-specific impact.
        </p>
        <p>
          <strong>ACA subsidy note:</strong> Conversions increase MAGI. Keep MAGI below ~$120k (400% FPL) to
          preserve ACA marketplace subsidies during early retirement.
        </p>
        <p>
          <strong>Pro-rata rule:</strong> If you have pre-tax IRA balances at conversion time, each conversion
          is partly taxable based on the ratio of pre-tax to total IRA funds.
        </p>
      </div>
    </div>
  );
}
