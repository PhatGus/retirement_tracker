import { RETIREMENT_MILESTONES, OWNER_PROFILE } from '../data/accounts.js';
import { formatCurrency, formatPercent } from '../utils/formatters.js';
import { progressToTarget, calculateWithdrawal, SAFE_WITHDRAWAL_RATE } from '../utils/finance.js';
import AssumptionIndicator from './AssumptionIndicator.jsx';
import { useGlobalPlan } from '../store/GlobalPlanContext.jsx';

const BIRTH_YEAR = new Date(OWNER_PROFILE.dob).getFullYear();
const DEFAULT_MILESTONE_50 = RETIREMENT_MILESTONES.find((m) => m.age === 50);

function Stat({ label, value, sub, testId }) {
  return (
    <div className="bg-gray-50 rounded-xl p-4 text-center" data-testid={testId}>
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
      <p className="text-xl font-bold text-gray-900 mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

/**
 * @param {{
 *   totalValue: number,
 *   scenario?: { retirementAge: number, withdrawalRate: number },
 *   projectedAtRetirement?: number,
 *   projectedAccessibleAtRetirement: number,
 *   projectedLockedAt60: number,
 *   accessibleTarget: number,
 *   onNavigateToSpendingFreedom?: () => void,
 * }} props
 */
export default function Overview({
  totalValue = 0,
  scenario,
  projectedAtRetirement,
  projectedAccessibleAtRetirement = 0,
  projectedLockedAt60 = 0,
  accessibleTarget = 4_500_000,
  onNavigateToSpendingFreedom,
}) {
  const { globalPlan } = useGlobalPlan();
  const retirementAge = scenario?.retirementAge ?? OWNER_PROFILE.retirementAge;
  const withdrawalRate = scenario?.withdrawalRate ?? SAFE_WITHDRAWAL_RATE;
  const retirementYear = BIRTH_YEAR + retirementAge;
  const yearsRemaining = retirementYear - new Date().getFullYear();
  const effectiveProjected = projectedAtRetirement ?? DEFAULT_MILESTONE_50.projectedValue;

  // Determine if we're in redirect period (bonus only) or post-redirect (bonus + monthly)
  const redirectDate = new Date(globalPlan.contributions.redirectEndDate);
  const today = new Date();
  const isInRedirectPeriod = today < redirectDate;

  // Annual investment display
  const annualInvestment = globalPlan.contributions.bonusInvested +
    (globalPlan.contributions.monthlyInvested * 12);
  const investmentLabel = isInRedirectPeriod
    ? `bonus only · redirect ends ${redirectDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`
    : 'bonus + monthly contributions';

  // For ages < 59.5, use accessible balance for SWR calculation; otherwise use total portfolio
  const isEarlyRetirement = retirementAge < 60;
  const swrBase = isEarlyRetirement ? projectedAccessibleAtRetirement : effectiveProjected;
  const projectedWithdrawal = calculateWithdrawal(swrBase, withdrawalRate);

  // Progress bar measures projected accessible balance vs accessible target
  const progress = progressToTarget(projectedAccessibleAtRetirement, accessibleTarget);
  const pctClamped = Math.min(progress * 100, 100);

  return (
    <section aria-label="Portfolio overview" className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
      <div>
        <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">Total Portfolio</p>
        <p className="text-5xl font-bold text-gray-900 mt-1 tabular-nums" data-testid="total-value">
          {formatCurrency(totalValue)}
        </p>
        <p className="text-sm text-gray-500 mt-1">
          As of April 2026 · target retirement age {retirementAge} · {retirementYear}
        </p>
      </div>

      {/* Accessible/Locked Split Callout — Projected values at key ages */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4" data-testid="accessible-split">
        <p className="text-sm font-semibold text-blue-900 mb-2">Projected portfolio split:</p>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-blue-700 font-medium">Accessible (spendable)</p>
            <p className="text-2xl font-bold text-blue-900 tabular-nums">{formatCurrency(projectedAccessibleAtRetirement)}</p>
            <p className="text-xs text-blue-600 mt-0.5">Brokerage + BTC + Options · at age {retirementAge}</p>
          </div>
          <div>
            <p className="text-blue-700 font-medium">Locked until 59.5</p>
            <p className="text-2xl font-bold text-blue-900 tabular-nums">{formatCurrency(projectedLockedAt60)}</p>
            <p className="text-xs text-blue-600 mt-0.5">IRAs + 401k + HSA · projected to age 60</p>
          </div>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-sm mb-2">
          <span className="font-medium text-gray-700">Projected accessible vs. target (age {retirementAge})</span>
          <span className="font-bold text-gray-900" data-testid="progress-pct">
            {formatPercent(progress)}
          </span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
          <div
            className="h-4 bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full transition-all"
            style={{ width: `${pctClamped}%` }}
            role="progressbar"
            aria-valuenow={Math.round(pctClamped)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${formatPercent(progress)} of accessible target`}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-1.5">
          <span>$0</span>
          <span>Target: {formatCurrency(accessibleTarget)} (25× first-year expenses)</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat
          label={`${(withdrawalRate * 100).toFixed(1)}% Withdrawal @ ${retirementAge}`}
          value={formatCurrency(projectedWithdrawal)}
          sub={isEarlyRetirement
            ? `from ${formatCurrency(swrBase)} accessible`
            : `from ${formatCurrency(effectiveProjected)} total portfolio`}
          testId="stat-withdrawal"
        />
        <Stat
          label="Annual Investment"
          value={`${formatCurrency(annualInvestment)}/yr`}
          sub={investmentLabel}
          testId="stat-contribution"
        />
        <Stat
          label="Years to Retirement"
          value={yearsRemaining}
          sub={`age ${retirementAge} · ${retirementYear}`}
          testId="stat-years"
        />
      </div>

      <div
        className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800"
        role="note"
        aria-label="SWR horizon caveat"
      >
        <strong>45-year horizon:</strong> The 4% rule is calibrated for 30-year retirements.
        Retiring at 50 implies ~45 years of withdrawals — historically survivable but with greater
        sequence-of-returns risk. Consider a 3.5% scenario for conservative planning.
      </div>

      {onNavigateToSpendingFreedom && (
        <AssumptionIndicator
          monthlyInvested={globalPlan.contributions.monthlyInvested}
          bonusInvested={globalPlan.contributions.bonusInvested}
          redirectEndDate={globalPlan.contributions.redirectEndDate}
          onEditClick={onNavigateToSpendingFreedom}
        />
      )}
    </section>
  );
}
