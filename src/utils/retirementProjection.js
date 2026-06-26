/**
 * Portfolio projection utilities for "Life in Retirement" tab.
 * Projects portfolio balance from retirement to age 90, incorporating category-based
 * spending floor, annual growth rate, spending ceiling, and life events.
 * Calculates health status (green/yellow/red) based on planned spend vs. ceiling.
 */

import {
  calculatePlannedSpendAtAge,
  calculateSpendingCeiling,
  calculateSpendingUpside,
  getCategoryBreakdownAtAge,
  getExpenseBreakdownAtAge, // Legacy function for backwards compatibility
} from './retirementExpenses.js';
import { FULL_ACCESS_AGE } from './cashflow.js';

/**
 * Safe withdrawal rate (4% = Trinity Study standard).
 */
export const DEFAULT_SWR = 0.04;

/**
 * Health status thresholds based on planned spend vs. ceiling.
 * NEW MODEL: Ceiling = dynamic % of portfolio value each year.
 * - Green: planned < ceiling (upside available)
 * - Yellow: planned within 10% of ceiling (90-100%)
 * - Red: planned > ceiling (overspending)
 */
export const HEALTH_STATUS = {
  GREEN: 'green',
  YELLOW: 'yellow',
  RED: 'red',
};

/**
 * Calculate health status based on planned spend vs. ceiling.
 *
 * @param {number} plannedSpend - Planned annual spending (floor + growth + events)
 * @param {number} ceiling - Spending ceiling (portfolio * ceilingPct)
 * @returns {'green' | 'yellow' | 'red'}
 */
export function getHealthStatus(plannedSpend, ceiling) {
  if (ceiling === 0) return HEALTH_STATUS.RED;
  const ratio = plannedSpend / ceiling;
  if (ratio > 1.0) return HEALTH_STATUS.RED; // Overspending
  if (ratio >= 0.9) return HEALTH_STATUS.YELLOW; // Within 10% of ceiling
  return HEALTH_STATUS.GREEN; // Upside available
}

/**
 * Project portfolio from retirement age to target age, net of expenses and events.
 *
 * NEW SPENDING MODEL:
 * - Spending floor: sum of active expense categories with individual inflation
 * - Growth rate: annual lifestyle creep on top of category inflation
 * - Ceiling: dynamic % of portfolio value (default 4%)
 * - Planned spend: floor + growth + life events
 * - Upside: ceiling - planned (available to upgrade lifestyle)
 *
 * BRIDGE PERIOD (50-60):
 * - Accessible (taxable) accounts used first
 * - Restricted (IRAs, 401k, HSA) grow untouched
 * - At age 60: restricted merges into accessible
 *
 * @param {{
 *   accessibleAtRetirement: number,
 *   restrictedAtRetirement: number,
 *   accessibleReturnRate: number,
 *   restrictedReturnRate: number,
 *   expenseCategories?: Array<{
 *     annualAmount: number,
 *     startAge: number,
 *     endAge: number | null,
 *     inflationRate: number,
 *   }>,
 *   spendingGrowthRate?: number,
 *   spendingCeilingPct?: number,
 *   baselineExpenses?: number, // LEGACY: for backwards compatibility
 *   events: Array<{
 *     oneTimeCost: number,
 *     annualCost: number,
 *     startAge: number,
 *     endAge: number | null,
 *   }>,
 *   retirementAge: number,
 *   endAge: number,
 *   birthYear: number,
 *   ssAnnualIncome?: number,
 *   ssStartAge?: number,
 *   swr?: number,
 * }} params
 * @returns {Array<{
 *   age: number,
 *   year: number,
 *   accessible: number,
 *   restricted: number,
 *   restrictedBeforeMerge: number,
 *   total: number,
 *   floor: number,
 *   growthAdjusted: number,
 *   eventCosts: number,
 *   plannedSpend: number,
 *   ceiling: number,
 *   upside: number,
 *   healthStatus: 'green' | 'yellow' | 'red',
 *   // LEGACY fields for backwards compatibility:
 *   baselineExpenses?: number,
 *   totalExpenses?: number,
 *   spendingCapacity?: number,
 *   surplus?: number,
 * }>}
 */
export function projectRetirement({
  accessibleAtRetirement,
  restrictedAtRetirement,
  accessibleReturnRate,
  restrictedReturnRate,
  expenseCategories,
  spendingGrowthRate = 0.02,
  spendingCeilingPct = 0.04,
  baselineExpenses, // LEGACY: for backwards compatibility
  events,
  retirementAge,
  endAge,
  birthYear,
  ssAnnualIncome = 0,
  ssStartAge = 70,
  swr = DEFAULT_SWR,
}) {
  const rows = [];
  let accessible = accessibleAtRetirement;
  let restricted = restrictedAtRetirement;

  // Determine if using new category model or legacy baseline model
  const useCategories = Array.isArray(expenseCategories) && expenseCategories.length > 0;

  for (let age = retirementAge; age <= endAge; age++) {
    const year = birthYear + age;
    const fullAccess = age >= FULL_ACCESS_AGE;

    // Capture pre-merge values for age 60 display
    const restrictedBeforeMerge = restricted;

    // Merge restricted accounts at age 60
    if (fullAccess && restricted > 0) {
      accessible += restricted;
      restricted = 0;
    }

    const totalPortfolio = accessible + restricted;

    // Calculate spending using NEW category-based model or LEGACY baseline model
    let floor, growthAdjusted, eventCosts, plannedSpend, ceiling, upside, healthStatus;
    let legacyBaselineExpenses, legacyTotalExpenses, legacySpendingCapacity, legacySurplus;

    if (useCategories) {
      // NEW MODEL: category-based spending with floor/ceiling dynamics
      const spendData = calculatePlannedSpendAtAge({
        categories: expenseCategories,
        spendingGrowthRate,
        lifeEvents: events,
        targetAge: age,
        retirementAge,
      });

      floor = spendData.floor;
      growthAdjusted = spendData.growthAdjusted;
      eventCosts = spendData.lifeEventCosts;
      plannedSpend = spendData.planned;

      // During bridge period (age < 60), ceiling based on accessible balance only
      // After age 60, ceiling based on total portfolio (accessible + restricted merged)
      const spendableBalance = fullAccess ? totalPortfolio : accessible;
      ceiling = calculateSpendingCeiling(spendableBalance, spendingCeilingPct);
      upside = calculateSpendingUpside(ceiling, plannedSpend);
      healthStatus = getHealthStatus(plannedSpend, ceiling);
    } else {
      // LEGACY MODEL: single baseline expense with inflation
      const breakdown = getExpenseBreakdownAtAge({
        baselineExpenses: baselineExpenses || 0,
        retirementAge,
        targetAge: age,
        events,
      });

      legacyBaselineExpenses = breakdown.baseline;
      eventCosts = breakdown.total - breakdown.baseline;
      legacyTotalExpenses = breakdown.total;

      const spendableBalance = fullAccess ? totalPortfolio : accessible;
      legacySpendingCapacity = spendableBalance * swr;
      legacySurplus = legacySpendingCapacity - legacyTotalExpenses;

      // Map legacy values to new fields
      floor = legacyBaselineExpenses;
      growthAdjusted = legacyBaselineExpenses;
      plannedSpend = legacyTotalExpenses;
      ceiling = legacySpendingCapacity;
      upside = legacySurplus;
      healthStatus = getHealthStatus(plannedSpend, ceiling);
    }

    // Social Security income (if age >= SS start age)
    const ssIncome = age >= ssStartAge ? ssAnnualIncome : 0;
    const netExpenses = Math.max(0, plannedSpend - ssIncome);

    // Record state BEFORE withdrawal and growth
    const row = {
      age,
      year,
      accessible,
      restricted,
      restrictedBeforeMerge,
      total: totalPortfolio,
      floor,
      growthAdjusted,
      eventCosts,
      plannedSpend,
      ceiling,
      upside,
      healthStatus,
    };

    // Add legacy fields if using legacy model
    if (!useCategories) {
      row.baselineExpenses = legacyBaselineExpenses;
      row.totalExpenses = legacyTotalExpenses;
      row.spendingCapacity = legacySpendingCapacity;
      row.surplus = legacySurplus;
    }

    rows.push(row);

    // Deduct expenses from accessible, then apply growth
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
 * Extract milestone data at specific ages for the Legacy Table.
 *
 * @param {ReturnType<typeof projectRetirement>} projection
 * @param {number[]} milestoneAges - Ages to extract (e.g., [60, 70, 75, 80, 90])
 * @returns {Array<{
 *   age: number,
 *   portfolioValue: number,
 *   spendingCapacity: number,
 *   totalExpenses: number,
 *   surplus: number,
 *   healthStatus: 'green' | 'yellow' | 'red',
 * }>}
 */
export function getMilestoneData(projection, milestoneAges) {
  return milestoneAges.map((age) => {
    const row = projection.find((p) => p.age === age);
    if (!row) {
      return {
        age,
        portfolioValue: 0,
        spendingCapacity: 0,
        totalExpenses: 0,
        surplus: 0,
        healthStatus: HEALTH_STATUS.RED,
      };
    }

    return {
      age,
      portfolioValue: row.total,
      spendingCapacity: row.spendingCapacity,
      totalExpenses: row.totalExpenses,
      surplus: row.surplus,
      healthStatus: row.healthStatus,
    };
  });
}

/**
 * Calculate the impact of an inheritance split at a specific age.
 *
 * @param {ReturnType<typeof projectRetirement>} projection
 * @param {number} inheritanceAge - Age when inheritance occurs
 * @param {number} numberOfHeirs - Number of heirs to split between
 * @param {number} [swr=DEFAULT_SWR] - Safe withdrawal rate for income calculation
 * @returns {{
 *   totalPortfolio: number,
 *   perHeir: number,
 *   annualIncomePerHeir: number,
 * }}
 */
export function calculateInheritance(projection, inheritanceAge, numberOfHeirs, swr = DEFAULT_SWR) {
  const row = projection.find((p) => p.age === inheritanceAge);
  const totalPortfolio = row?.total ?? 0;
  const perHeir = totalPortfolio / numberOfHeirs;
  const annualIncomePerHeir = perHeir * swr;

  return {
    totalPortfolio,
    perHeir,
    annualIncomePerHeir,
  };
}

/**
 * Find the first age where spending capacity exceeds expenses and remains so.
 *
 * @param {ReturnType<typeof projectRetirement>} projection
 * @param {number} consecutiveYears - Number of consecutive years required (default 3)
 * @returns {{
 *   age: number | null,
 *   year: number | null,
 * }}
 */
export function findFirstSustainableSurplus(projection, consecutiveYears = 3) {
  for (let i = 0; i < projection.length - consecutiveYears + 1; i++) {
    const consecutive = projection.slice(i, i + consecutiveYears);
    if (consecutive.every((row) => row.surplus >= 0)) {
      return {
        age: consecutive[0].age,
        year: consecutive[0].year,
      };
    }
  }

  return {
    age: null,
    year: null,
  };
}
