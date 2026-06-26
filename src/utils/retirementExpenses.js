/**
 * Single source of truth for retirement expense calculations.
 * NEW MODEL: Category-based spending floor with dynamic ceiling.
 * LEGACY: Still supports old baseline + events model for backwards compatibility.
 */

import { getInflatedExpenses } from './expenseProjection.js';
import { getEventCostAtAge } from '../data/lifeEvents.js';

/**
 * Default expense inflation rate (2.5%/yr).
 */
export const DEFAULT_EXPENSE_INFLATION_RATE = 0.025;

/**
 * Default annual spending growth rate (2%/yr) - lifestyle creep on top of inflation.
 */
export const DEFAULT_SPENDING_GROWTH_RATE = 0.02;

/**
 * Default spending ceiling as percentage of portfolio (4% = Trinity Study SWR).
 */
export const DEFAULT_SPENDING_CEILING_PCT = 0.04;

// ============================================================================
// NEW CATEGORY-BASED SPENDING MODEL
// ============================================================================

/**
 * Calculate a single expense category's cost at a given age.
 * Each category has its own inflation rate and start/end age.
 *
 * @param {{
 *   annualAmount: number,
 *   startAge: number,
 *   endAge: number | null,
 *   inflationRate: number,
 * }} category
 * @param {number} targetAge - Age to calculate for
 * @param {number} retirementAge - Base age (typically 50)
 * @returns {number}
 */
export function getCategoryCostAtAge(category, targetAge, retirementAge) {
  // Check if category is active at this age
  if (targetAge < category.startAge) return 0;
  if (category.endAge !== null && targetAge > category.endAge) return 0;

  // Inflate from retirement age to target age using category's own inflation rate
  const yearsElapsed = targetAge - retirementAge;
  return category.annualAmount * Math.pow(1 + category.inflationRate, yearsElapsed);
}

/**
 * Calculate the spending floor at a given age (sum of all active categories, inflated).
 * This is the baseline — no growth rate applied yet.
 *
 * @param {Array<{
 *   annualAmount: number,
 *   startAge: number,
 *   endAge: number | null,
 *   inflationRate: number,
 * }>} categories
 * @param {number} targetAge
 * @param {number} retirementAge
 * @returns {number}
 */
export function calculateFloorAtAge(categories, targetAge, retirementAge) {
  return categories.reduce(
    (sum, category) => sum + getCategoryCostAtAge(category, targetAge, retirementAge),
    0
  );
}

/**
 * Calculate planned spend at a given age: floor + growth rate + life events.
 *
 * @param {{
 *   categories: Array<{annualAmount: number, startAge: number, endAge: number | null, inflationRate: number}>,
 *   spendingGrowthRate: number,
 *   lifeEvents: Array<{oneTimeCost: number, annualCost: number, startAge: number, endAge: number | null}>,
 *   targetAge: number,
 *   retirementAge: number,
 * }} params
 * @returns {{
 *   floor: number,
 *   growthAdjusted: number,
 *   lifeEventCosts: number,
 *   planned: number,
 * }}
 */
export function calculatePlannedSpendAtAge({ categories, spendingGrowthRate, lifeEvents, targetAge, retirementAge }) {
  // 1. Calculate floor (categories inflated individually)
  const floor = calculateFloorAtAge(categories, targetAge, retirementAge);

  // 2. Apply annual growth rate on top of floor (lifestyle creep)
  const yearsInRetirement = targetAge - retirementAge;
  const growthAdjusted = floor * Math.pow(1 + spendingGrowthRate, yearsInRetirement);

  // 3. Add life events
  const lifeEventCosts = lifeEvents.reduce((sum, event) => sum + getEventCostAtAge(event, targetAge), 0);

  // 4. Total planned spend
  const planned = growthAdjusted + lifeEventCosts;

  return {
    floor,
    growthAdjusted,
    lifeEventCosts,
    planned,
  };
}

/**
 * Calculate spending ceiling for a given portfolio value.
 *
 * IMPORTANT: During bridge period (ages 50-59), pass ONLY the accessible/spendable balance.
 * Locked retirement accounts should NOT be included in the ceiling calculation until age 60+.
 *
 * @param {number} portfolioValue - Spendable portfolio balance (accessible during bridge, total after 60)
 * @param {number} [ceilingPct=DEFAULT_SPENDING_CEILING_PCT] - Ceiling as % of portfolio (default 4%)
 * @returns {number} Maximum sustainable spending for the year
 */
export function calculateSpendingCeiling(portfolioValue, ceilingPct = DEFAULT_SPENDING_CEILING_PCT) {
  return portfolioValue * ceilingPct;
}

/**
 * Calculate spending upside (ceiling - planned).
 *
 * @param {number} ceiling
 * @param {number} planned
 * @returns {number}
 */
export function calculateSpendingUpside(ceiling, planned) {
  return ceiling - planned;
}

/**
 * Get breakdown of expenses by category at a specific age.
 *
 * @param {{
 *   categories: Array<{
 *     id: string,
 *     label: string,
 *     annualAmount: number,
 *     startAge: number,
 *     endAge: number | null,
 *     inflationRate: number,
 *     category: string,
 *   }>,
 *   targetAge: number,
 *   retirementAge: number,
 * }} params
 * @returns {Array<{id: string, label: string, amount: number, category: string}>}
 */
export function getCategoryBreakdownAtAge({ categories, targetAge, retirementAge }) {
  return categories
    .map((cat) => ({
      id: cat.id,
      label: cat.label,
      amount: getCategoryCostAtAge(cat, targetAge, retirementAge),
      category: cat.category,
    }))
    .filter((cat) => cat.amount > 0); // Only include active categories
}

// ============================================================================
// LEGACY FUNCTIONS (for backwards compatibility)
// ============================================================================

/**
 * Calculate baseline expenses at a given age, with inflation.
 *
 * @param {number} baselineExpenses - Annual expenses at retirement age (age 50)
 * @param {number} retirementAge - Age when retirement begins (typically 50)
 * @param {number} targetAge - Age to calculate expenses for
 * @param {number} [inflationRate=DEFAULT_EXPENSE_INFLATION_RATE] - Annual inflation rate
 * @returns {number}
 */
export function getBaselineExpensesAtAge(baselineExpenses, retirementAge, targetAge, inflationRate = DEFAULT_EXPENSE_INFLATION_RATE) {
  return getInflatedExpenses(baselineExpenses, retirementAge, targetAge, inflationRate);
}

/**
 * Calculate total expenses at a given age, including baseline and life events.
 *
 * @param {{
 *   baselineExpenses: number,
 *   retirementAge: number,
 *   targetAge: number,
 *   events: Array<{
 *     oneTimeCost: number,
 *     annualCost: number,
 *     startAge: number,
 *     endAge: number | null,
 *   }>,
 *   inflationRate?: number,
 * }} params
 * @returns {number}
 */
export function getTotalExpensesAtAge({ baselineExpenses, retirementAge, targetAge, events, inflationRate = DEFAULT_EXPENSE_INFLATION_RATE }) {
  // Start with baseline expenses (inflated)
  const baseline = getBaselineExpensesAtAge(baselineExpenses, retirementAge, targetAge, inflationRate);

  // Add costs from all active events
  const eventCosts = events.reduce((sum, event) => sum + getEventCostAtAge(event, targetAge), 0);

  return baseline + eventCosts;
}

/**
 * Generate expense schedule from retirement to a target age, including events.
 *
 * @param {{
 *   baselineExpenses: number,
 *   retirementAge: number,
 *   endAge: number,
 *   events: Array<{
 *     oneTimeCost: number,
 *     annualCost: number,
 *     startAge: number,
 *     endAge: number | null,
 *   }>,
 *   inflationRate?: number,
 * }} params
 * @returns {Array<{
 *   age: number,
 *   baselineExpenses: number,
 *   eventCosts: number,
 *   totalExpenses: number,
 * }>}
 */
export function getExpenseSchedule({ baselineExpenses, retirementAge, endAge, events, inflationRate = DEFAULT_EXPENSE_INFLATION_RATE }) {
  const schedule = [];

  for (let age = retirementAge; age <= endAge; age++) {
    const baseline = getBaselineExpensesAtAge(baselineExpenses, retirementAge, age, inflationRate);
    const eventCosts = events.reduce((sum, event) => sum + getEventCostAtAge(event, age), 0);

    schedule.push({
      age,
      baselineExpenses: baseline,
      eventCosts,
      totalExpenses: baseline + eventCosts,
    });
  }

  return schedule;
}

/**
 * Calculate the cumulative cost of all events over the retirement period.
 *
 * @param {{
 *   events: Array<{
 *     oneTimeCost: number,
 *     annualCost: number,
 *     startAge: number,
 *     endAge: number | null,
 *   }>,
 *   retirementAge: number,
 *   endAge: number,
 * }} params
 * @returns {number}
 */
export function getTotalEventCost({ events, retirementAge, endAge }) {
  let total = 0;

  for (let age = retirementAge; age <= endAge; age++) {
    total += events.reduce((sum, event) => sum + getEventCostAtAge(event, age), 0);
  }

  return total;
}

/**
 * Get a breakdown of expenses by category at a specific age.
 *
 * @param {{
 *   baselineExpenses: number,
 *   retirementAge: number,
 *   targetAge: number,
 *   events: Array<{
 *     oneTimeCost: number,
 *     annualCost: number,
 *     startAge: number,
 *     endAge: number | null,
 *     category: string,
 *     label: string,
 *   }>,
 *   inflationRate?: number,
 * }} params
 * @returns {{
 *   baseline: number,
 *   lifestyle: number,
 *   giving: number,
 *   education: number,
 *   custom: number,
 *   total: number,
 * }}
 */
export function getExpenseBreakdownAtAge({ baselineExpenses, retirementAge, targetAge, events, inflationRate = DEFAULT_EXPENSE_INFLATION_RATE }) {
  const baseline = getBaselineExpensesAtAge(baselineExpenses, retirementAge, targetAge, inflationRate);

  const breakdown = {
    baseline,
    lifestyle: 0,
    giving: 0,
    education: 0,
    custom: 0,
    total: baseline,
  };

  events.forEach((event) => {
    const cost = getEventCostAtAge(event, targetAge);
    if (cost > 0) {
      breakdown[event.category] = (breakdown[event.category] || 0) + cost;
      breakdown.total += cost;
    }
  });

  return breakdown;
}
