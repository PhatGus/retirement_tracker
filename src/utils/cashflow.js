/**
 * Year-by-year retirement cash flow simulation.
 *
 * Before FULL_ACCESS_AGE (59.5 proxy), only taxable (accessible) accounts can be
 * drawn without penalty. Restricted accounts grow untouched until they unlock.
 * At FULL_ACCESS_AGE restricted and accessible merge into a single pool.
 */

export const FULL_ACCESS_AGE = 60;
export const DEFAULT_PLAN_TO_AGE = 85;
export const DEFAULT_SWR = 0.04;

/**
 * Annual cost of one expense item at a given age.
 * Returns 0 when outside the active range or not a repeat year.
 *
 * @param {{ startAge: number, endAge: number|null, amount: number, repeatEvery: number|null }} expense
 * @param {number} age
 * @returns {number}
 */
export function getExpenseAtAge(expense, age) {
  if (age < expense.startAge) return 0;
  if (expense.endAge !== null && age > expense.endAge) return 0;
  if (expense.repeatEvery != null) {
    return (age - expense.startAge) % expense.repeatEvery === 0 ? expense.amount : 0;
  }
  return expense.amount;
}

/**
 * Sum all active expenses at a given age.
 *
 * @param {object[]} expenses
 * @param {number} age
 * @returns {number}
 */
export function sumExpensesAtAge(expenses, age) {
  return expenses.reduce((sum, exp) => sum + getExpenseAtAge(exp, age), 0);
}

/**
 * Build year-by-year cash flow rows from retirementAge through planToAge.
 *
 * Pre-FULL_ACCESS_AGE: expenses must be funded from accessible (taxable) accounts.
 * The restricted portfolio grows untouched and merges at FULL_ACCESS_AGE.
 * Post-FULL_ACCESS_AGE: 4% SWR of the merged portfolio is the sustainable income benchmark.
 *
 * @param {{
 *   accessibleAtRetirement: number,
 *   restrictedAtRetirement: number,
 *   accessibleReturnRate: number,
 *   restrictedReturnRate: number,
 *   expenses: object[],
 *   retirementAge: number,
 *   birthYear: number,
 *   planToAge?: number,
 *   swr?: number,
 *   ssAnnualIncome?: number,
 *   ssStartAge?: number,
 * }} params
 * @returns {object[]}
 */
export function buildCashFlow({
  accessibleAtRetirement,
  restrictedAtRetirement,
  accessibleReturnRate,
  restrictedReturnRate,
  expenses,
  retirementAge,
  birthYear,
  planToAge = DEFAULT_PLAN_TO_AGE,
  swr = DEFAULT_SWR,
  ssAnnualIncome = 0,
  ssStartAge = 70,
}) {
  const rows = [];
  let accessible = accessibleAtRetirement;
  let restricted = restrictedAtRetirement;

  for (let age = retirementAge; age <= planToAge; age++) {
    const year = birthYear + age;
    const totalExpenses = sumExpensesAtAge(expenses, age);
    const fullAccess = age >= FULL_ACCESS_AGE;
    const ssIncome = age >= ssStartAge ? ssAnnualIncome : 0;

    if (fullAccess && restricted > 0) {
      accessible += restricted;
      restricted = 0;
    }

    // SWR-based annual spending capacity from portfolio; SS offsets portfolio draw.
    const incomeCapacity = accessible * swr;
    const surplus = incomeCapacity + ssIncome - totalExpenses;
    const isShortfall = surplus < 0;
    // How much the portfolio actually needs to cover after SS income.
    const portfolioDraw = Math.max(0, totalExpenses - ssIncome);

    rows.push({
      age,
      year,
      totalExpenses,
      incomeCapacity,
      ssIncome,
      portfolioDraw,
      accessible,
      restricted,
      surplus,
      isShortfall,
      fullAccess,
    });

    const draw = Math.min(portfolioDraw, Math.max(0, accessible));
    accessible = Math.max(0, (accessible - draw) * (1 + accessibleReturnRate));
    if (!fullAccess) restricted *= 1 + restrictedReturnRate;
  }

  return rows;
}
