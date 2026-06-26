/**
 * Financial projection utilities.
 * All calculations use exact numbers; rounding happens only at display layer.
 */

import { projectAccessible, accessibleBalance, accessibleWeightedReturnRate } from './paycheckPlan.js';

/** Safe withdrawal rate — Trinity Study / Bengen standard */
export const SAFE_WITHDRAWAL_RATE = 0.04;

/**
 * Accessible (spendable) target at age 50 for early retirement.
 * This is the amount needed in accessible accounts (Brokerage + BTC + Options)
 * to support early retirement before age 59.5 when other accounts unlock.
 */
export const ACCESSIBLE_TARGET_AGE_50 = 4_500_000;

/**
 * Project the future value of a portfolio with regular monthly contributions.
 * Uses the standard FV formula with monthly compounding.
 *
 * FV = PV × (1 + r/12)^(n×12) + PMT × [((1 + r/12)^(n×12) − 1) / (r/12)]
 *
 * @param {number} presentValue - Current portfolio value in dollars
 * @param {number} annualReturnRate - Annual return as decimal (e.g. 0.164 for 16.4%)
 * @param {number} years - Number of years to project
 * @param {number} monthlyContribution - Monthly contribution in dollars
 * @returns {number} Projected future value in dollars
 */
export function projectValue(presentValue, annualReturnRate, years, monthlyContribution = 0) {
  if (years <= 0) return presentValue;

  const n = years * 12;

  if (annualReturnRate === 0) {
    return presentValue + monthlyContribution * n;
  }

  const r = annualReturnRate / 12;
  const growthFactor = Math.pow(1 + r, n);
  const fvPrincipal = presentValue * growthFactor;
  const fvContributions = monthlyContribution * ((growthFactor - 1) / r);
  return fvPrincipal + fvContributions;
}

/**
 * Calculate the annual withdrawal amount at a given safe withdrawal rate.
 *
 * @param {number} portfolioValue - Total portfolio value in dollars
 * @param {number} [rate=SAFE_WITHDRAWAL_RATE] - Withdrawal rate as decimal
 * @returns {number} Annual withdrawal in dollars
 */
export function calculateWithdrawal(portfolioValue, rate = SAFE_WITHDRAWAL_RATE) {
  return portfolioValue * rate;
}

/**
 * Calculate the portfolio value required to sustain a given annual spend.
 * Inverse of the SWR formula: required = annualSpend / rate.
 *
 * @param {number} annualSpend - Required annual spending in dollars
 * @param {number} [rate=SAFE_WITHDRAWAL_RATE] - Withdrawal rate as decimal
 * @returns {number} Required portfolio size in dollars
 */
export function requiredPortfolio(annualSpend, rate = SAFE_WITHDRAWAL_RATE) {
  return annualSpend / rate;
}

/**
 * Calculate how many years until retirement given the owner's birth year
 * and target retirement age.
 *
 * @param {number} birthYear - Four-digit birth year
 * @param {number} retirementAge - Target retirement age
 * @param {number} [currentYear] - Current year (defaults to Date.now())
 * @returns {number} Whole years remaining (floor)
 */
export function yearsToRetirement(birthYear, retirementAge, currentYear = new Date().getFullYear()) {
  const retirementYear = birthYear + retirementAge;
  return Math.max(0, retirementYear - currentYear);
}

/**
 * Calculate the percentage progress toward a retirement target.
 *
 * @param {number} currentValue - Current portfolio value
 * @param {number} target - Retirement target amount
 * @returns {number} Progress as a decimal (0–1, may exceed 1)
 */
export function progressToTarget(currentValue, target) {
  if (target <= 0) return 0;
  return currentValue / target;
}

/**
 * Classify an account's access tier before age 59.5.
 * Drives badge color in AccountsTable; keeps access logic out of components.
 *
 * @param {string} accountType - e.g. 'Roth IRA', 'Traditional IRA'
 * @returns {'free' | 'partial' | 'restricted'}
 */
export function getAccountAccessTier(accountType) {
  switch (accountType) {
    case 'Taxable Brokerage':
    case 'Crypto':
    case 'Options':
      return 'free';
    case 'Roth IRA':
    case 'HSA':
      return 'partial'; // Roth: contributions free / earnings at 59.5; HSA: medical free / general at 65
    case 'Traditional IRA':
    case '401k':
      return 'restricted'; // 10% penalty + income tax before 59.5; SEPP exception available
    default:
      return 'free';
  }
}

/**
 * Tax treatment groups. Each group contains the account types that share the
 * same withdrawal tax treatment.
 */
export const TAX_GROUPS = {
  'tax-free': {
    key: 'tax-free',
    label: 'Tax-Free',
    subtitle: 'Roth IRA + HSA',
    description: 'Qualified withdrawals are tax-free. Roth contribution basis is accessible at any age; HSA withdrawals are tax-free for qualified medical expenses.',
    accountTypes: ['Roth IRA', 'HSA'],
  },
  'tax-deferred': {
    key: 'tax-deferred',
    label: 'Tax-Deferred',
    subtitle: 'Traditional IRA + 401k',
    description: 'Pre-tax contributions. All withdrawals taxed as ordinary income. 10% early withdrawal penalty before 59.5 — 72(t) SEPP exception available.',
    accountTypes: ['Traditional IRA', '401k'],
  },
  taxable: {
    key: 'taxable',
    label: 'Taxable',
    subtitle: 'Brokerage + Crypto + Options',
    description: 'No restrictions. Long-term gains taxed at preferential LTCG rates (0%–20%). Primary income source from ages 50–59.5.',
    accountTypes: ['Taxable Brokerage', 'Crypto', 'Options'],
  },
};

/**
 * Return the tax group key for an account type.
 *
 * @param {string} accountType
 * @returns {'tax-free' | 'tax-deferred' | 'taxable'}
 */
export function getTaxGroup(accountType) {
  for (const group of Object.values(TAX_GROUPS)) {
    if (group.accountTypes.includes(accountType)) return group.key;
  }
  return 'taxable';
}

/**
 * Group accounts by tax treatment and compute per-group summary stats.
 *
 * When `scenarioMonthlyContribution` is provided it overrides per-account
 * values: the full amount is attributed to the taxable group (where brokerage
 * contributions land) and other groups receive 0. Otherwise per-account
 * `monthlyContribution` fields are summed within each group.
 *
 * When `bonusProjectionParams` is provided, the taxable group uses projectAccessible()
 * with March bonus logic instead of the old monthly drip model.
 *
 * @param {object[]} accounts
 * @param {number} yearsToProject - Years until the target retirement date
 * @param {number} [scenarioMonthlyContribution] - Portfolio-level monthly contribution override (legacy, for Cash Flow tab)
 * @param {object} [bonusProjectionParams] - Optional params for March bonus projection
 * @param {number} bonusProjectionParams.monthlyInvested - Monthly contribution (not including bonus)
 * @param {number} bonusProjectionParams.bonusInvested - Annual bonus invested in March
 * @param {number} bonusProjectionParams.bonusMonth - Month bonus lands (1-12, default 3)
 * @param {string|Date} bonusProjectionParams.redirectEndDate - Date when monthly contributions resume
 * @param {number} bonusProjectionParams.returnRate - Annual return rate as decimal
 * @param {string|Date} bonusProjectionParams.asOfDate - Projection start date
 * @param {string|Date} bonusProjectionParams.dob - Date of birth
 * @returns {object[]} One entry per tax group, ordered tax-free → tax-deferred → taxable
 */
export function groupAccountsByTax(accounts, yearsToProject, scenarioMonthlyContribution, bonusProjectionParams) {
  const grandTotal = accounts.reduce((s, a) => s + a.value, 0);
  const useOverride = scenarioMonthlyContribution !== undefined;
  const useBonusProjection = bonusProjectionParams !== undefined;

  return Object.values(TAX_GROUPS).map((group) => {
    const groupAccounts = accounts.filter((a) => group.accountTypes.includes(a.type));

    // For taxable group with bonus projection, use accessibleBalance() for consistency
    const totalValue = (group.key === 'taxable' && useBonusProjection)
      ? accessibleBalance(accounts)
      : groupAccounts.reduce((s, a) => s + a.value, 0);

    let monthlyContribution;
    if (group.key === 'taxable' && useBonusProjection) {
      // During redirect period, monthly contributions are paused
      const today = new Date(bonusProjectionParams.asOfDate);
      const redirectEnd = new Date(bonusProjectionParams.redirectEndDate);
      const isInRedirectPeriod = today < redirectEnd;

      monthlyContribution = isInRedirectPeriod ? 0 : bonusProjectionParams.monthlyInvested;
    } else if (useOverride) {
      monthlyContribution = group.key === 'taxable' ? scenarioMonthlyContribution : 0;
    } else {
      monthlyContribution = groupAccounts.reduce((s, a) => s + (a.monthlyContribution ?? 0), 0);
    }

    const weightedReturnRate =
      totalValue > 0
        ? groupAccounts.reduce((s, a) => s + (a.value / totalValue) * (a.returnRate ?? 0), 0)
        : 0;

    // For taxable group with bonus projection params, use projectAccessible() for correct March bonus logic
    let projectedValue;
    if (group.key === 'taxable' && useBonusProjection) {
      const startBalance = accessibleBalance(accounts);
      const birthDate = new Date(bonusProjectionParams.dob);
      const currentAge = Math.floor((new Date(bonusProjectionParams.asOfDate) - birthDate) / (365.25 * 24 * 60 * 60 * 1000));
      const targetAge = currentAge + yearsToProject;
      const untilDate = new Date(birthDate.getFullYear() + targetAge, birthDate.getMonth(), birthDate.getDate());

      const projection = projectAccessible({
        start: startBalance,
        asOfDate: bonusProjectionParams.asOfDate,
        untilDate,
        monthlyInvested: bonusProjectionParams.monthlyInvested,
        bonusInvested: bonusProjectionParams.bonusInvested,
        returnRate: bonusProjectionParams.returnRate,
        redirectEndDate: bonusProjectionParams.redirectEndDate,
        bonusMonth: bonusProjectionParams.bonusMonth ?? 3,
      });

      projectedValue = projection[projection.length - 1].balance;
    } else {
      projectedValue = projectValue(totalValue, weightedReturnRate, yearsToProject, monthlyContribution);
    }

    return {
      key: group.key,
      label: group.label,
      subtitle: group.subtitle,
      description: group.description,
      accounts: groupAccounts,
      totalValue,
      monthlyContribution,
      weightedReturnRate,
      projectedValue,
      pctOfPortfolio: grandTotal > 0 ? totalValue / grandTotal : 0,
    };
  });
}

/**
 * Account types that are accessible before age 59.5 without penalty.
 * These are the accounts available for spending at early retirement (age 50).
 */
export const ACCESSIBLE_ACCOUNT_TYPES = ['Taxable Brokerage', 'Crypto', 'Options'];

/**
 * Account types that are locked until age 59.5 (with penalties/restrictions before that).
 */
export const LOCKED_ACCOUNT_TYPES = ['Traditional IRA', '401k', 'Roth IRA', 'HSA'];

/**
 * Split accounts into accessible (free at 50) vs locked (restricted until 59.5+).
 *
 * @param {Array<{type: string, value: number}>} accounts
 * @returns {{accessible: Array, locked: Array}}
 */
export function splitAccessibleLocked(accounts) {
  const accessible = accounts.filter((a) => ACCESSIBLE_ACCOUNT_TYPES.includes(a.type));
  const locked = accounts.filter((a) => LOCKED_ACCOUNT_TYPES.includes(a.type));
  return { accessible, locked };
}

/**
 * Project accessible and locked balances separately at specific milestone ages.
 * Returns both accessible and locked projections, plus total.
 *
 * DEPRECATED: Use projectMilestonesWithBonus() instead for correct March bonus modeling.
 *
 * @param {Array<{value: number, returnRate: number|null, type: string}>} accounts
 * @param {number} monthlyContribution - Goes to taxable/accessible accounts
 * @param {number[]} targetYears - Years from now for each milestone
 * @returns {Array<{accessible: number, locked: number, total: number}>}
 */
export function projectMilestonesWithSplit(accounts, monthlyContribution, targetYears) {
  const { accessible, locked } = splitAccessibleLocked(accounts);

  const accessibleTotal = accessible.reduce((sum, a) => sum + a.value, 0);
  const lockedTotal = locked.reduce((sum, a) => sum + a.value, 0);

  const accessibleRate = accessibleTotal > 0
    ? accessible.reduce((sum, a) => sum + (a.value / accessibleTotal) * (a.returnRate ?? 0), 0)
    : 0;

  const lockedRate = lockedTotal > 0
    ? locked.reduce((sum, a) => sum + (a.value / lockedTotal) * (a.returnRate ?? 0), 0)
    : 0;

  return targetYears.map((years) => {
    const accessibleProjected = projectValue(accessibleTotal, accessibleRate, years, monthlyContribution);
    const lockedProjected = projectValue(lockedTotal, lockedRate, years, 0); // No contributions to locked accounts
    return {
      accessible: accessibleProjected,
      locked: lockedProjected,
      total: accessibleProjected + lockedProjected,
    };
  });
}

/**
 * Project accessible and locked balances using correct March bonus modeling.
 * Uses projectAccessible() from paycheckPlan.js for accurate bonus timing.
 *
 * @param {object} params
 * @param {Array<{value: number, returnRate: number|null, type: string}>} params.accounts
 * @param {number} params.monthlyInvested - Monthly contribution (not including bonus)
 * @param {number} params.bonusInvested - Annual bonus invested (lands in March)
 * @param {number} params.bonusMonth - Month bonus lands (1-12, default 3 for March)
 * @param {string|Date} params.redirectEndDate - Date when monthly contributions resume
 * @param {number} params.returnRate - Annual return rate as decimal
 * @param {string|Date} params.asOfDate - Projection start date
 * @param {number[]} params.targetAges - Ages to project to
 * @param {string|Date} params.dob - Date of birth
 * @returns {Array<{age: number, accessible: number, locked: number, total: number}>}
 */
export function projectMilestonesWithBonus({
  accounts,
  monthlyInvested,
  bonusInvested,
  bonusMonth = 3,
  redirectEndDate,
  returnRate,
  asOfDate,
  targetAges,
  dob,
}) {
  const { locked } = splitAccessibleLocked(accounts);

  // Use the exact same functions as Spending Freedom for accessible accounts
  const accessibleStart = accessibleBalance(accounts);

  // Calculate locked total and weighted return rate
  const lockedTotal = locked.reduce((sum, a) => sum + a.value, 0);
  const lockedRate = lockedTotal > 0
    ? locked.reduce((sum, a) => sum + (a.value / lockedTotal) * (a.returnRate ?? 0), 0)
    : 0;

  return targetAges.map((targetAge) => {
    // Calculate target date for this age
    const birthDate = new Date(dob);
    const untilDate = new Date(birthDate.getFullYear() + targetAge, birthDate.getMonth(), birthDate.getDate());

    // Project accessible with correct March bonus logic - use returnRate parameter (can be user-selected scenario)
    const accessibleProjection = projectAccessible({
      start: accessibleStart,
      asOfDate,
      untilDate,
      monthlyInvested,
      bonusInvested,
      returnRate,  // Use the passed-in returnRate (supports scenario toggling)
      redirectEndDate,
      bonusMonth,
    });

    const accessibleProjected = accessibleProjection[accessibleProjection.length - 1].balance;

    // Project locked with simple compound growth (no contributions)
    const yearsToAge = targetAge - Math.floor((new Date(asOfDate) - new Date(dob)) / (365.25 * 24 * 60 * 60 * 1000));
    const lockedProjected = projectValue(lockedTotal, lockedRate, yearsToAge, 0);

    return {
      age: targetAge,
      accessible: accessibleProjected,
      locked: lockedProjected,
      total: accessibleProjected + lockedProjected,
    };
  });
}

/**
 * Project portfolio value at specific milestone ages using a blended
 * weighted-average return across all accounts.
 *
 * @param {Array<{value: number, returnRate: number|null}>} accounts
 * @param {number} monthlyContribution
 * @param {number[]} targetYears - Years from now for each milestone
 * @returns {number[]} Projected values at each milestone
 */
export function projectMilestones(accounts, monthlyContribution, targetYears) {
  const totalValue = accounts.reduce((sum, a) => sum + a.value, 0);

  const weightedRate = accounts.reduce((sum, a) => {
    const rate = a.returnRate ?? 0;
    return sum + (a.value / totalValue) * rate;
  }, 0);

  return targetYears.map((years) => projectValue(totalValue, weightedRate, years, monthlyContribution));
}
