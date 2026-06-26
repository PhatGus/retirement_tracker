/**
 * Projection utilities for Legacy & Lifestyle feature.
 * Projects portfolio growth from retirement to age 90, net of inflation-adjusted expenses.
 */

import { FULL_ACCESS_AGE } from './cashflow.js';
import { getInflatedExpenses } from './expenseProjection.js';
import {
  LEGACY_PROJECTION_START_AGE,
  LEGACY_PROJECTION_END_AGE,
  WEALTH_TABLE_AGES,
  INHERITANCE_SWR,
  NUMBER_OF_HEIRS,
} from '../data/legacyConfig.js';

/**
 * Project portfolio value from retirement to age 90, net of inflation-adjusted annual expenses.
 *
 * Expense model:
 * - Base expenses from Cash Flow tab (retirementAnnualExpenses)
 * - Inflated at 2.5%/yr from retirement age
 * - Deducted BEFORE growth each year: balance = (balance - expenses) * (1 + returnRate)
 *
 * Account model:
 * - Accessible (taxable) used first until age 60
 * - Restricted (IRAs, 401k, HSA) grow untouched until age 60
 * - At age 60, restricted merges into accessible
 *
 * @param {{
 *   accessibleAtRetirement: number,
 *   restrictedAtRetirement: number,
 *   accessibleReturnRate: number,
 *   restrictedReturnRate: number,
 *   retirementAnnualExpenses: number,
 *   retirementAge: number,
 *   birthYear: number,
 *   ssAnnualIncome?: number,
 *   ssStartAge?: number,
 *   expenseInflationRate?: number,
 * }} params
 * @returns {Array<{
 *   age: number,
 *   year: number,
 *   accessible: number,
 *   restricted: number,
 *   total: number,
 *   totalExpenses: number,
 *   surplus: number,
 *   cumulativeSurplus: number,
 * }>}
 */
export function projectLegacyWealth({
  accessibleAtRetirement,
  restrictedAtRetirement,
  accessibleReturnRate,
  restrictedReturnRate,
  retirementAnnualExpenses,
  retirementAge,
  birthYear,
  ssAnnualIncome = 0,
  ssStartAge = 70,
  expenseInflationRate = 0.025,
}) {
  const rows = [];
  let accessible = accessibleAtRetirement;
  let restricted = restrictedAtRetirement;
  let cumulativeSurplus = 0;

  for (let age = retirementAge; age <= LEGACY_PROJECTION_END_AGE; age++) {
    const year = birthYear + age;
    const fullAccess = age >= FULL_ACCESS_AGE;

    // Merge restricted accounts at age 60
    if (fullAccess && restricted > 0) {
      accessible += restricted;
      restricted = 0;
    }

    // Calculate inflated expenses for this age
    const totalExpenses = getInflatedExpenses(
      retirementAnnualExpenses,
      retirementAge,
      age,
      expenseInflationRate
    );

    // Social Security income (if age >= SS start age)
    const ssIncome = age >= ssStartAge ? ssAnnualIncome : 0;

    // Surplus = income - expenses (before portfolio withdrawals)
    const surplus = ssIncome - totalExpenses;
    cumulativeSurplus += surplus;

    // Record balances BEFORE withdrawal and growth for this year
    rows.push({
      age,
      year,
      accessible,
      restricted,
      total: accessible + restricted,
      totalExpenses,
      surplus,
      cumulativeSurplus: Math.max(0, cumulativeSurplus),
    });

    // Deduct expenses from accessible, then apply growth
    // balance_end = (balance_start - expenses) * (1 + returnRate)
    const netExpenses = Math.max(0, totalExpenses - ssIncome);
    const draw = Math.min(netExpenses, accessible);
    accessible = Math.max(0, (accessible - draw) * (1 + accessibleReturnRate));

    // Restricted grows untouched until merged at age 60
    if (!fullAccess) {
      restricted *= 1 + restrictedReturnRate;
    }
  }

  return rows;
}

/**
 * Extract wealth data at specific milestone ages for table display.
 *
 * @param {ReturnType<typeof projectLegacyWealth>} projection
 * @param {number[]} [ages=WEALTH_TABLE_AGES]
 * @returns {Array<{
 *   age: number,
 *   portfolioValue: number,
 *   annualSurplus: number,
 *   cumulativeGiveable: number,
 * }>}
 */
export function getWealthTableData(projection, ages = WEALTH_TABLE_AGES) {
  return ages.map((age) => {
    const row = projection.find((p) => p.age === age);
    if (!row) {
      return {
        age,
        portfolioValue: 0,
        annualSurplus: 0,
        cumulativeGiveable: 0,
      };
    }

    return {
      age,
      portfolioValue: row.total,
      annualSurplus: row.surplus,
      cumulativeGiveable: row.cumulativeSurplus,
    };
  });
}

/**
 * Calculate inheritance split at a specific age.
 *
 * @param {ReturnType<typeof projectLegacyWealth>} projection
 * @param {number} age - Age when inheritance occurs
 * @param {number} [heirs=NUMBER_OF_HEIRS] - Number of heirs to split between
 * @param {number} [swr=INHERITANCE_SWR] - Safe withdrawal rate for income calculation
 * @returns {{
 *   totalPortfolio: number,
 *   perHeir: number,
 *   annualIncomePerHeir: number,
 * }}
 */
export function calculateInheritance(projection, age, heirs = NUMBER_OF_HEIRS, swr = INHERITANCE_SWR) {
  const row = projection.find((p) => p.age === age);
  const totalPortfolio = row?.total ?? 0;
  const perHeir = totalPortfolio / heirs;
  const annualIncomePerHeir = perHeir * swr;

  return {
    totalPortfolio,
    perHeir,
    annualIncomePerHeir,
  };
}

/**
 * Calculate the impact of annual giving on final portfolio value.
 *
 * @param {ReturnType<typeof projectLegacyWealth>} baseProjection - Projection without giving
 * @param {number} annualGiving - Dollar amount given away each year
 * @param {number} givingStartAge - Age when giving begins
 * @returns {{
 *   portfolioWithoutGiving: number,
 *   portfolioWithGiving: number,
 *   totalGiven: number,
 *   impactOnInheritance: number,
 * }}
 */
export function calculateGivingImpact(baseProjection, annualGiving, givingStartAge) {
  const finalAge = LEGACY_PROJECTION_END_AGE;
  const portfolioWithoutGiving = baseProjection.find((p) => p.age === finalAge)?.total ?? 0;

  // Calculate total given (years of giving * annual amount)
  const yearsOfGiving = Math.max(0, finalAge - givingStartAge + 1);
  const totalGiven = annualGiving * yearsOfGiving;

  // Estimate portfolio with giving by subtracting total given and lost growth
  // Simplified: assume giving comes from surplus, so it reduces portfolio by given amount
  // plus lost compound growth on that amount
  const avgReturnRate = 0.10; // Conservative estimate for retirement portfolio
  const avgYearsGrowing = yearsOfGiving / 2; // Rough approximation
  const lostGrowth = totalGiven * Math.pow(1 + avgReturnRate, avgYearsGrowing) - totalGiven;
  const portfolioWithGiving = Math.max(0, portfolioWithoutGiving - totalGiven - lostGrowth);

  return {
    portfolioWithoutGiving,
    portfolioWithGiving,
    totalGiven,
    impactOnInheritance: portfolioWithoutGiving - portfolioWithGiving,
  };
}

/**
 * Determine when a lifestyle item becomes permanently affordable.
 * "Affordable" means the annual surplus permanently exceeds the carry cost.
 *
 * @param {ReturnType<typeof projectLegacyWealth>} projection
 * @param {number} annualCarryCost - Annual cost of the lifestyle item
 * @returns {{
 *   affordableAge: number | null,
 *   affordableYear: number | null,
 *   isCurrentlyAffordable: boolean,
 * }}
 */
export function whenAffordable(projection, annualCarryCost) {
  // Find the first age where surplus >= carry cost and remains so for 3+ years
  for (let i = 0; i < projection.length - 2; i++) {
    const row = projection[i];
    const next1 = projection[i + 1];
    const next2 = projection[i + 2];

    if (
      row.surplus >= annualCarryCost &&
      next1.surplus >= annualCarryCost &&
      next2.surplus >= annualCarryCost
    ) {
      return {
        affordableAge: row.age,
        affordableYear: row.year,
        isCurrentlyAffordable: row.age === LEGACY_PROJECTION_START_AGE,
      };
    }
  }

  return {
    affordableAge: null,
    affordableYear: null,
    isCurrentlyAffordable: false,
  };
}

/**
 * Calculate the impact of a lifestyle purchase on the retirement target.
 * For pre-retirement purchases, checks if they would drain accessible portfolio.
 * For post-retirement purchases, checks if surplus can cover carry costs.
 *
 * @param {{
 *   accessibleBalance: number,
 *   retirementTarget: number,
 *   purchaseCost: number,
 *   annualCarryCost: number,
 *   isPreRetirement: boolean,
 * }} params
 * @returns {{
 *   affordableNow: boolean,
 *   impactOnTarget: number,
 *   targetStillMet: boolean,
 *   message: string,
 * }}
 */
export function calculateLifestyleImpact({
  accessibleBalance,
  retirementTarget,
  purchaseCost,
  annualCarryCost,
  isPreRetirement,
}) {
  if (isPreRetirement) {
    // Pre-retirement: check if purchase would drain accessible portfolio below target
    const balanceAfterPurchase = accessibleBalance - purchaseCost;
    const targetStillMet = balanceAfterPurchase >= retirementTarget * 0.95; // 5% tolerance
    const impactOnTarget = purchaseCost;

    return {
      affordableNow: balanceAfterPurchase > 0,
      impactOnTarget,
      targetStillMet,
      message: targetStillMet
        ? 'Purchase would not impact retirement target'
        : `Purchase would set retirement target back by $${Math.round(impactOnTarget).toLocaleString()}`,
    };
  } else {
    // Post-retirement: check if surplus covers carry costs
    return {
      affordableNow: true, // Assume post-retirement means portfolio is established
      impactOnTarget: 0,
      targetStillMet: true,
      message: 'Check surplus to see when carry costs are covered',
    };
  }
}

/**
 * Generate a list of custom lifestyle items with unique IDs.
 *
 * @param {string} label
 * @param {number} purchaseCost
 * @param {number} annualCarryCost
 * @returns {{
 *   id: string,
 *   label: string,
 *   purchaseCost: number,
 *   annualCarryCost: number,
 *   category: 'custom',
 *   isCustom: true,
 * }}
 */
export function createCustomLifestyleItem(label, purchaseCost, annualCarryCost) {
  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    label,
    purchaseCost,
    annualCarryCost,
    category: 'custom',
    isCustom: true,
  };
}
