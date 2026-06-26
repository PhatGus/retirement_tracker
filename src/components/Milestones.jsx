import { SPENDING_PLAN } from '../data/accounts.js';
import { formatCurrency } from '../utils/formatters.js';
import { calculateWithdrawal, SAFE_WITHDRAWAL_RATE } from '../utils/finance.js';

const CURRENT_YEAR = new Date().getFullYear();

function MilestoneCard({ milestone, targetAge, withdrawalRate }) {
  const { age, year, projectedValue, accessible, locked } = milestone;
  const yearsAway = year - CURRENT_YEAR;
  const isTarget = age === targetAge;
  const isFullAccess = age >= 60;
  const rate = withdrawalRate ?? SAFE_WITHDRAWAL_RATE;
  const hasAccessibleSplit = accessible !== undefined && locked !== undefined;

  // For age 50, use accessible balance for SWR calculation (not total portfolio)
  const swrBase = isTarget && hasAccessibleSplit ? accessible : projectedValue;
  const withdrawal = calculateWithdrawal(swrBase, rate);

  // At the target retirement age, compute the gap between SWR and year-1 spend.
  const spendAtTarget =
    SPENDING_PLAN.find((r) => r.age === targetAge)?.annualSpend ??
    SPENDING_PLAN[0]?.annualSpend ??
    0;
  const gapAtRetirement = isTarget ? withdrawal - spendAtTarget : null;
  const isDeficit = gapAtRetirement !== null && gapAtRetirement < 0;

  return (
    <div
      className={`rounded-2xl border p-5 space-y-3 ${
        isTarget
          ? 'border-emerald-400 bg-emerald-50 shadow-md'
          : 'border-gray-200 bg-white shadow-sm'
      }`}
      data-testid={`milestone-${age}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Age {age} · {year}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">{yearsAway} years away</p>
        </div>
        {isTarget && (
          <span className="text-xs font-bold text-emerald-700 bg-emerald-100 rounded-full px-2 py-0.5">
            Target
          </span>
        )}
      </div>

      {/* Show accessible/locked split for age 50 */}
      {isTarget && hasAccessibleSplit && !isFullAccess ? (
        <div className="space-y-2">
          <div className="bg-white rounded-lg p-3 border border-gray-200">
            <p className="text-xs text-gray-600 font-medium mb-1">ACCESSIBLE (spendable at {age})</p>
            <p className="text-2xl font-bold text-emerald-700 tabular-nums">{formatCurrency(accessible)}</p>
            <p className="text-xs text-gray-500 mt-0.5">Brokerage + BTC + Options</p>
            <p className="text-sm text-emerald-600 mt-1 font-medium">
              {(rate * 100).toFixed(1)}% SWR → {formatCurrency(withdrawal)}/yr
            </p>
          </div>
          <div className="bg-white rounded-lg p-3 border border-gray-200">
            <p className="text-xs text-gray-600 font-medium mb-1">LOCKED until 59.5</p>
            <p className="text-2xl font-bold text-blue-700 tabular-nums">{formatCurrency(locked)}</p>
            <p className="text-xs text-gray-500 mt-0.5">IRAs + 401k + HSA</p>
            <p className="text-xs text-blue-600 mt-1">Available age 59.5+</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-2 border border-gray-300">
            <p className="text-xs text-gray-600 font-medium">TOTAL PORTFOLIO</p>
            <p className="text-xl font-bold text-gray-900 tabular-nums">{formatCurrency(projectedValue)}</p>
          </div>
        </div>
      ) : (
        <div>
          <p className="text-2xl font-bold text-gray-900 tabular-nums">
            {formatCurrency(projectedValue)}
          </p>
          <p className="text-sm text-gray-500 mt-0.5">
            {(rate * 100).toFixed(1)}% SWR → {formatCurrency(withdrawal)}/yr
          </p>
        </div>
      )}

      {/* Age 50 gap warning */}
      {isTarget && gapAtRetirement !== null && (
        <div
          className={`rounded-lg p-2.5 text-xs ${
            isDeficit
              ? 'bg-amber-50 border border-amber-200 text-amber-800'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}
          data-testid="retirement-gap"
        >
          <strong>Year-1 spend: {formatCurrency(spendAtTarget)}</strong>
          <br />
          {isDeficit
            ? `Gap: ${formatCurrency(Math.abs(gapAtRetirement))}/yr — cover from brokerage principal or Roth contribution basis.`
            : `Surplus: ${formatCurrency(gapAtRetirement)}/yr`}
        </div>
      )}

      {/* Age 60 full access note */}
      {isFullAccess && (
        <p className="text-xs text-gray-500 border-t border-gray-100 pt-2">
          Full penalty-free access to all accounts from age 59.5 onward.
        </p>
      )}
    </div>
  );
}

/**
 * @param {{
 *   milestones: Array<{age:number,year:number,projectedValue:number}>,
 *   targetAge?: number,
 *   withdrawalRate?: number,
 * }} props
 */
export default function Milestones({ milestones = [], targetAge = 50, withdrawalRate }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {milestones.map((m) => (
        <MilestoneCard key={m.age} milestone={m} targetAge={targetAge} withdrawalRate={withdrawalRate} />
      ))}
    </div>
  );
}
