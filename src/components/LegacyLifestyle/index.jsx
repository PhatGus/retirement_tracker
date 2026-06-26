import { useMemo } from 'react';
import { useGlobalPlan } from '../../store/GlobalPlanContext.jsx';
import { OWNER_PROFILE } from '../../data/accounts.js';
import { accessibleBalance, accessibleWeightedReturnRate } from '../../utils/paycheckPlan.js';
import { projectLegacyWealth } from '../../utils/legacyProjection.js';
import WealthTimeline from './WealthTimeline.jsx';

/**
 * Legacy & Lifestyle tab — visualize wealth trajectory, inheritance planning,
 * giving capacity, and lifestyle milestone affordability.
 *
 * @param {{
 *   accounts: Array<{type: string, value: number, returnRate: number}>,
 *   lockedAccounts: Array<{type: string, value: number, returnRate: number}>,
 * }} props
 */
export default function LegacyLifestyle({ accounts, lockedAccounts }) {
  const {
    retirementAnnualExpenses,
  } = useGlobalPlan();

  // Calculate starting balances
  const accessibleAtRetirement = useMemo(
    () => accessibleBalance(accounts),
    [accounts]
  );

  const restrictedAtRetirement = useMemo(
    () => lockedAccounts.reduce((sum, acc) => sum + (acc.value || 0), 0),
    [lockedAccounts]
  );

  // Calculate weighted return rates
  const accessibleReturnRate = useMemo(
    () => accessibleWeightedReturnRate(accounts),
    [accounts]
  );

  const restrictedReturnRate = useMemo(() => {
    if (!Array.isArray(lockedAccounts) || lockedAccounts.length === 0) return 0.10;
    const totalValue = lockedAccounts.reduce((sum, acc) => sum + acc.value, 0);
    if (totalValue === 0) return 0.10;
    return lockedAccounts.reduce((sum, acc) => sum + (acc.value / totalValue) * (acc.returnRate || 0.10), 0);
  }, [lockedAccounts]);

  // Social Security inputs (default to 0 if not set)
  const ssAnnualIncome = OWNER_PROFILE.ssAnnualIncome || 0;
  const ssStartAge = OWNER_PROFILE.ssStartAge || 70;

  // Generate legacy projection to age 90
  const projection = useMemo(() => {
    return projectLegacyWealth({
      accessibleAtRetirement,
      restrictedAtRetirement,
      accessibleReturnRate,
      restrictedReturnRate,
      retirementAnnualExpenses: retirementAnnualExpenses,
      retirementAge: OWNER_PROFILE.retirementAge,
      birthYear: new Date(OWNER_PROFILE.dob).getFullYear(),
      ssAnnualIncome,
      ssStartAge,
    });
  }, [
    accessibleAtRetirement,
    restrictedAtRetirement,
    accessibleReturnRate,
    restrictedReturnRate,
    retirementAnnualExpenses,
    ssAnnualIncome,
    ssStartAge,
  ]);

  return (
    <div className="space-y-6">
      <header className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-xl font-semibold text-gray-900">Legacy & Lifestyle</h2>
        <p className="text-sm text-gray-500 mt-1">
          Portfolio projection from retirement to age 90, net of inflation-adjusted expenses.
        </p>
      </header>

      {/* Family Wealth Timeline */}
      <WealthTimeline projection={projection} />
    </div>
  );
}
