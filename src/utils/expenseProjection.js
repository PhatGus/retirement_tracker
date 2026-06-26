/**
 * Shared expense projection and inflation utilities.
 * Single source of truth for inflating expenses across all tabs:
 * Cash Flow, Bridge Period, Legacy & Lifestyle.
 */

/**
 * Default inflation rate for expenses (2.5% annual).
 */
export const DEFAULT_EXPENSE_INFLATION_RATE = 0.025;

/**
 * Calculate inflated expenses for a target age based on base expenses at a base age.
 *
 * @param {number} baseExpenses - Annual expenses at the base age (e.g., retirement age)
 * @param {number} baseAge - Age when baseExpenses apply
 * @param {number} targetAge - Age to calculate inflated expenses for
 * @param {number} [inflationRate=0.025] - Annual inflation rate (default 2.5%)
 * @returns {number} - Inflated annual expenses at target age
 *
 * @example
 * // Base expenses of $200K at age 50, inflated to age 55
 * getInflatedExpenses(200000, 50, 55) // ~$226,280
 */
export function getInflatedExpenses(baseExpenses, baseAge, targetAge, inflationRate = DEFAULT_EXPENSE_INFLATION_RATE) {
  if (targetAge <= baseAge) return baseExpenses;
  const yearsElapsed = targetAge - baseAge;
  return baseExpenses * Math.pow(1 + inflationRate, yearsElapsed);
}

/**
 * Generate an array of inflated expenses for a range of ages.
 *
 * @param {number} baseExpenses - Annual expenses at the base age
 * @param {number} baseAge - Age when baseExpenses apply
 * @param {number} startAge - First age in the range
 * @param {number} endAge - Last age in the range (inclusive)
 * @param {number} [inflationRate=0.025] - Annual inflation rate
 * @returns {Array<{age: number, expenses: number}>}
 *
 * @example
 * // Generate expenses from age 50 to 60
 * getExpenseSchedule(200000, 50, 50, 60)
 * // Returns: [{age: 50, expenses: 200000}, {age: 51, expenses: 205000}, ...]
 */
export function getExpenseSchedule(baseExpenses, baseAge, startAge, endAge, inflationRate = DEFAULT_EXPENSE_INFLATION_RATE) {
  const schedule = [];
  for (let age = startAge; age <= endAge; age++) {
    schedule.push({
      age,
      expenses: getInflatedExpenses(baseExpenses, baseAge, age, inflationRate),
    });
  }
  return schedule;
}
