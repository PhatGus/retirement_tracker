import { useMemo, useState } from 'react';
import PaycheckLevers from './PaycheckLevers.jsx';
import AssumptionsPanel from './AssumptionsPanel.jsx';
import SafetyGauge from './SafetyGauge.jsx';
import CheckpointTrack from './CheckpointTrack.jsx';
import {
  accessibleBalance,
  accessibleWeightedReturnRate,
  ageAt,
  projectAccessible,
  getCheckpointsFromProjection,
  projectionAtCheckpoints,
  nextCheckpoint,
  overallStatus,
  hasIntermediateWarnings,
} from '../../utils/paycheckPlan.js';
import {
  RETURN_RATE_OPTIONS,
  CHECKPOINT_AGES,
} from '../../data/spendingFreedomConfig.js';
import { formatCurrency, formatCurrencyCompact } from '../../utils/formatters.js';
import { OWNER_PROFILE } from '../../data/accounts.js';
import { useGlobalPlan } from '../../store/GlobalPlanContext.jsx';

/**
 * Spending Freedom — answers "Can I spend my excess salary if my bonus covers
 * the investment baseline?"
 *
 * Reads projection drivers from global store (monthlyInvested, bonusInvested, etc.).
 * Writes to global store on every lever change.
 * Keeps display-only state local (monthlyPostExpenseSurplus, bonusGross, etc.).
 *
 * @param {{ accounts: Array<{type: string, value: number}> }} props
 */
export default function SpendingFreedom({ accounts }) {
  const { globalPlan, retirementTarget, updateContributions, updateAssumptions } = useGlobalPlan();

  const today = useMemo(() => new Date(), []);
  const asOfAge = useMemo(() => ageAt(OWNER_PROFILE.dob, today), [today]);
  const startBalance = useMemo(() => accessibleBalance(accounts), [accounts]);

  // Final checkpoint age (age 50)
  const finalCheckpointAge = CHECKPOINT_AGES[CHECKPOINT_AGES.length - 1];

  // Calculate the actual weighted return rate from accessible accounts
  const actualReturnRate = useMemo(() => accessibleWeightedReturnRate(accounts), [accounts]);

  // Build dynamic return rate options including the actual rate
  const returnRateOptions = useMemo(() => ({
    actual: {
      key: 'actual',
      label: `${(actualReturnRate * 100).toFixed(1)}% (actual)`,
      value: actualReturnRate
    },
    ...RETURN_RATE_OPTIONS,
  }), [actualReturnRate]);

  // Display-only state — not used for projections, just UI planning
  const [displayState, setDisplayState] = useState({
    monthlyPostExpenseSurplus: 2_000,
    bonusGross: 115_000,
    bonusTaxRate: 0.35,
    monthlyAllocations: [],
    bonusAllocations: [],
  });

  const returnRate = returnRateOptions[globalPlan.assumptions.returnRateKey]?.value ?? actualReturnRate;

  // Generate projection with current inputs
  const projection = useMemo(() => {
    const dob = new Date(OWNER_PROFILE.dob);
    const untilDate = new Date(dob.getFullYear() + finalCheckpointAge, dob.getMonth(), 1);
    return projectAccessible({
      start: startBalance,
      asOfDate: today,
      untilDate,
      monthlyInvested: globalPlan.contributions.monthlyInvested,
      bonusInvested: globalPlan.contributions.bonusInvested,
      returnRate,
      redirectEndDate: globalPlan.contributions.redirectEndDate,
    });
  }, [startBalance, today, finalCheckpointAge, globalPlan.contributions.monthlyInvested, globalPlan.contributions.bonusInvested, globalPlan.contributions.redirectEndDate, returnRate]);

  // Generate checkpoints from projection — "on track" means staying on the projection path
  const checkpoints = useMemo(
    () => getCheckpointsFromProjection(projection, OWNER_PROFILE.dob, CHECKPOINT_AGES),
    [projection]
  );

  const classifiedCheckpoints = useMemo(
    () => projectionAtCheckpoints(projection, OWNER_PROFILE.dob, checkpoints),
    [projection, checkpoints]
  );

  const next = useMemo(
    () => nextCheckpoint(today, OWNER_PROFILE.dob, checkpoints),
    [today, checkpoints]
  );
  const nextCheckpointStatus = useMemo(
    () => (next ? classifiedCheckpoints.find((c) => c.age === next.age) : null),
    [classifiedCheckpoints, next]
  );

  const overall = useMemo(() => overallStatus(classifiedCheckpoints), [classifiedCheckpoints]);
  const intermediateWarning = useMemo(() => hasIntermediateWarnings(classifiedCheckpoints), [classifiedCheckpoints]);

  // Handle lever changes — write projection drivers to global store
  const handleContributionChange = (updates) => {
    // If updates include monthlyInvested or bonusInvested, write to global store
    if ('monthlyInvested' in updates || 'bonusInvested' in updates || 'redirectEndDate' in updates) {
      updateContributions(updates);
    }
  };

  const handleAssumptionChange = (updates) => {
    if ('returnRateKey' in updates) {
      updateAssumptions(updates);
    }
  };

  const handleDisplayStateChange = (updates) => {
    setDisplayState((prev) => ({ ...prev, ...updates }));
  };

  const handleResetToDefaults = () => {
    // Reset both global plan and local display state
    updateContributions({
      monthlyInvested: 0,
      bonusInvested: 40_000,
      redirectEndDate: '2027-03-01',
    });
    updateAssumptions({
      returnRateKey: 'actual',
    });
    setDisplayState({
      monthlyPostExpenseSurplus: 2_000,
      bonusGross: 115_000,
      bonusTaxRate: 0.35,
      monthlyAllocations: [],
      bonusAllocations: [],
    });
  };

  return (
    <div className="space-y-6">
      <header className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Spending Freedom</h2>
            <p className="text-sm text-gray-500 mt-1">
              Can you spend your extra salary if the bonus carries the investment baseline?
              Adjust the levers and watch the gauge respond in real time.
            </p>
          </div>
          <button
            className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2 shrink-0"
            onClick={handleResetToDefaults}
          >
            Reset to defaults
          </button>
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StartingStat
            label="Accessible balance today"
            value={formatCurrency(startBalance)}
            sub="Brokerage + Bitcoin + Options"
            testId="start-accessible"
          />
          <StartingStat
            label="Age 50 projection"
            value={formatCurrencyCompact(checkpoints.find((c) => c.age === 50)?.target ?? 0)}
            sub={`Currently age ${asOfAge} · ${checkpoints.length} checkpoints`}
          />
          <StartingStat
            label="Overall status"
            value={
              overall === 'green'
                ? (intermediateWarning ? 'Monitor' : 'On track')
                : overall === 'yellow'
                ? 'Caution'
                : 'Off track'
            }
            sub={intermediateWarning ? 'Age 50 on track, watch intermediates' : 'Staying on projection path'}
            accent={overall}
            testId="overall-status"
          />
        </div>

        {/* Gap warning if projection doesn't hit retirement target */}
        {retirementTarget > 0 && checkpoints.find((c) => c.age === 50)?.target < retirementTarget * 0.95 && (
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-xs text-amber-800">
            <strong>⚠ Planning gap detected:</strong> Current projection ({formatCurrencyCompact(checkpoints.find((c) => c.age === 50)?.target ?? 0)})
            falls short of Cash Flow retirement target ({formatCurrencyCompact(retirementTarget)}).
            Consider increasing contributions or adjusting retirement expenses.
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SafetyGauge checkpoint={nextCheckpointStatus} asOfAge={asOfAge} />
        <CheckpointTrack checkpoints={classifiedCheckpoints} asOfAge={asOfAge} />
      </div>

      <PaycheckLevers
        globalPlan={globalPlan}
        displayState={displayState}
        onContributionChange={handleContributionChange}
        onDisplayStateChange={handleDisplayStateChange}
      />
      <AssumptionsPanel
        globalPlan={globalPlan}
        returnRateOptions={returnRateOptions}
        onAssumptionChange={handleAssumptionChange}
      />

      {/* Debug Panel */}
      <div className="bg-gray-900 text-gray-100 rounded-2xl shadow-sm border border-gray-700 p-6">
        <h3 className="text-sm font-semibold text-gray-300 mb-3">🔍 Debug: Projection Inputs</h3>
        <div className="grid grid-cols-2 gap-3 text-xs font-mono">
          <div>
            <span className="text-gray-400">monthlyInvested:</span>
            <span className="ml-2 text-emerald-400">{formatCurrency(globalPlan.contributions.monthlyInvested)}</span>
          </div>
          <div>
            <span className="text-gray-400">bonusInvested:</span>
            <span className="ml-2 text-emerald-400">{formatCurrency(globalPlan.contributions.bonusInvested)}</span>
          </div>
          <div>
            <span className="text-gray-400">redirectEndDate:</span>
            <span className="ml-2 text-blue-400">{globalPlan.contributions.redirectEndDate || 'null'}</span>
          </div>
          <div>
            <span className="text-gray-400">returnRate:</span>
            <span className="ml-2 text-purple-400">{(returnRate * 100).toFixed(2)}%</span>
          </div>
          <div>
            <span className="text-gray-400">startBalance:</span>
            <span className="ml-2 text-yellow-400">{formatCurrency(startBalance)}</span>
          </div>
          <div>
            <span className="text-gray-400">Age 50 checkpoint:</span>
            <span className="ml-2 text-pink-400">{formatCurrencyCompact(checkpoints.find((c) => c.age === 50)?.target ?? 0)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StartingStat({ label, value, sub, testId, accent }) {
  const accentColor =
    accent === 'green' ? 'text-emerald-700' :
    accent === 'yellow' ? 'text-amber-700' :
    accent === 'red' ? 'text-rose-700' : 'text-gray-900';
  return (
    <div className="bg-gray-50 rounded-xl p-3" data-testid={testId}>
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
      <p className={`text-lg font-bold mt-1 tabular-nums ${accentColor}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}
