/**
 * Calculate effective return rates based on user preferences
 * Supports fixed rates, glide paths, and custom per-account rates
 */

import { OWNER_PROFILE } from '../data/accounts.js';

const RETIREMENT_YEAR = new Date(OWNER_PROFILE.dob).getFullYear() + OWNER_PROFILE.retirementAge;

// Default glide path - becomes more conservative over time
const DEFAULT_GLIDE_PATH = [
  { yearsToRetirement: 20, stockAllocation: 0.90, returnRate: 0.12 },
  { yearsToRetirement: 15, stockAllocation: 0.80, returnRate: 0.11 },
  { yearsToRetirement: 10, stockAllocation: 0.70, returnRate: 0.10 },
  { yearsToRetirement: 5,  stockAllocation: 0.60, returnRate: 0.09 },
  { yearsToRetirement: 0,  stockAllocation: 0.50, returnRate: 0.08 },
  { yearsToRetirement: -5, stockAllocation: 0.40, returnRate: 0.07 },
  { yearsToRetirement: -10, stockAllocation: 0.30, returnRate: 0.06 },
];

/**
 * Calculate the glide path return rate for a given year
 * @param {number} year - The year to calculate for
 * @returns {number} The return rate for that year
 */
export function getGlidePathReturn(year) {
  const yearsToRetirement = RETIREMENT_YEAR - year;
  const sortedPath = [...DEFAULT_GLIDE_PATH].sort((a, b) => b.yearsToRetirement - a.yearsToRetirement);

  // Find the appropriate bracket and interpolate
  for (let i = 0; i < sortedPath.length - 1; i++) {
    if (yearsToRetirement <= sortedPath[i].yearsToRetirement &&
        yearsToRetirement > sortedPath[i + 1].yearsToRetirement) {
      // Interpolate between two points
      const upper = sortedPath[i];
      const lower = sortedPath[i + 1];
      const ratio = (yearsToRetirement - lower.yearsToRetirement) /
                   (upper.yearsToRetirement - lower.yearsToRetirement);

      return lower.returnRate + ratio * (upper.returnRate - lower.returnRate);
    }
  }

  // If beyond the range, use the closest endpoint
  if (yearsToRetirement > sortedPath[0].yearsToRetirement) {
    return sortedPath[0].returnRate;
  }
  return sortedPath[sortedPath.length - 1].returnRate;
}

/**
 * Get the effective return rate for an account based on strategy
 * @param {Object} account - The account object
 * @param {Object} assumptions - The global plan assumptions
 * @param {number} year - The year to calculate for (optional)
 * @returns {number} The effective return rate
 */
export function getEffectiveReturnRate(account, assumptions = {}, year = null) {
  const strategy = assumptions.returnStrategy || 'fixed';

  // Custom per-account rates take precedence
  if (strategy === 'custom' && assumptions.customReturnRates?.[account.name]) {
    return assumptions.customReturnRates[account.name];
  }

  // Glide path applies uniformly to all accounts
  if (strategy === 'glide') {
    const currentYear = year || new Date().getFullYear();
    return getGlidePathReturn(currentYear);
  }

  // Default to account's historical rate
  return account.returnRate;
}

/**
 * Calculate weighted average return for accessible accounts
 * @param {Array} accounts - Array of account objects
 * @param {Object} assumptions - The global plan assumptions
 * @param {number} year - The year to calculate for (optional)
 * @returns {number} Weighted average return rate
 */
export function getWeightedReturnRate(accounts, assumptions = {}, year = null) {
  const accessibleTypes = new Set(['Taxable Brokerage', 'Crypto', 'Options']);
  const accessibleAccounts = accounts.filter(acc => accessibleTypes.has(acc.type));

  if (accessibleAccounts.length === 0) return 0.10; // Default 10%

  const totalValue = accessibleAccounts.reduce((sum, acc) => sum + acc.value, 0);
  if (totalValue === 0) return 0.10;

  const weightedSum = accessibleAccounts.reduce((sum, acc) => {
    const weight = acc.value / totalValue;
    const rate = getEffectiveReturnRate(acc, assumptions, year);
    return sum + (weight * rate);
  }, 0);

  return weightedSum;
}

/**
 * Project value with year-aware return rates (for glide path)
 * @param {number} presentValue - Current value
 * @param {number} monthlyContribution - Monthly contribution
 * @param {number} years - Years to project
 * @param {Object} assumptions - Return rate assumptions
 * @param {number} startYear - Starting year for projections
 * @returns {number} Projected value
 */
export function projectWithVariableReturns(
  presentValue,
  monthlyContribution,
  years,
  assumptions = {},
  startYear = new Date().getFullYear()
) {
  if (assumptions.returnStrategy !== 'glide') {
    // Use simple compound interest for fixed rates
    const rate = assumptions.returnRate || 0.10;
    const monthlyRate = rate / 12;
    const months = years * 12;

    if (monthlyRate === 0) {
      return presentValue + (monthlyContribution * months);
    }

    const futureValue = presentValue * Math.pow(1 + monthlyRate, months);
    const contributionsFV = monthlyContribution *
      ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);

    return futureValue + contributionsFV;
  }

  // For glide path, calculate year by year
  let value = presentValue;
  for (let y = 0; y < years; y++) {
    const yearRate = getGlidePathReturn(startYear + y);
    const monthlyRate = yearRate / 12;

    // Compound existing value
    value *= Math.pow(1 + monthlyRate, 12);

    // Add contributions for this year
    if (monthlyContribution > 0) {
      value += monthlyContribution * ((Math.pow(1 + monthlyRate, 12) - 1) / monthlyRate);
    }
  }

  return value;
}