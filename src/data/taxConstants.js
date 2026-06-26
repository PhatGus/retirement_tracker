/**
 * Federal tax brackets and constants for 2026.
 * Source: IRS Rev. Proc. 2025-32, Tax Foundation May 2026
 *
 * All thresholds are for Married Filing Jointly (MFJ).
 */

export const TAX_YEAR = 2026;

/**
 * Federal ordinary income tax brackets (MFJ).
 * Each bracket specifies the rate and the upper threshold (inclusive).
 */
export const TAX_BRACKETS_ORDINARY_MFJ = [
  { rate: 0.10, upTo: 24_800 },
  { rate: 0.12, upTo: 100_800 },
  { rate: 0.22, upTo: 211_400 },
  { rate: 0.24, upTo: 403_550 },
  { rate: 0.32, upTo: 512_450 },
  { rate: 0.35, upTo: 768_700 },
  { rate: 0.37, upTo: Infinity },
];

/**
 * Long-term capital gains brackets (MFJ).
 * Applies to LTCG and qualified dividends.
 */
export const LTCG_BRACKETS_MFJ = [
  { rate: 0.00, upTo: 98_900 },
  { rate: 0.15, upTo: 613_700 },
  { rate: 0.20, upTo: Infinity },
];

/**
 * Standard deduction for MFJ (2026).
 */
export const STANDARD_DEDUCTION_MFJ = 32_200;

/**
 * Delaware state marginal income tax rate.
 * Note: Delaware retirement income may qualify for exclusions.
 * State tax modeling is informational only — consult a tax advisor.
 */
export const DELAWARE_MARGINAL_RATE = 0.066;

/**
 * Top of 22% bracket minus standard deduction = max conversion at 22% rate.
 * This is the "aggressive" conversion headroom during the bridge period.
 */
export const CONVERSION_HEADROOM_22PCT = 211_400 - STANDARD_DEDUCTION_MFJ; // $179,200

/**
 * Top of 12% bracket minus standard deduction = conservative conversion headroom.
 */
export const CONVERSION_HEADROOM_12PCT = 100_800 - STANDARD_DEDUCTION_MFJ; // $68,600

/**
 * Required Minimum Distribution (RMD) age per SECURE Act 2.0.
 */
export const RMD_AGE = 73;

/**
 * Full retirement age for Social Security (born 1989).
 */
export const SS_FULL_RETIREMENT_AGE = 67;

/**
 * Optimal Social Security claiming age (maximizes lifetime benefits).
 */
export const SS_OPTIMAL_CLAIMING_AGE = 70;

/**
 * Inflate a dollar threshold forward for future year projections.
 *
 * @param {number} threshold - Base year threshold
 * @param {number} yearsFromNow - Number of years to project forward
 * @param {number} [rate=0.025] - Annual inflation rate (default 2.5%)
 * @returns {number} - Inflated threshold
 */
export function inflatedThreshold(threshold, yearsFromNow, rate = 0.025) {
  if (yearsFromNow <= 0) return threshold;
  return threshold * Math.pow(1 + rate, yearsFromNow);
}

/**
 * Calculate marginal tax rate for a given taxable income.
 *
 * @param {number} taxableIncome - Taxable income after deductions
 * @param {Array<{rate: number, upTo: number}>} [brackets=TAX_BRACKETS_ORDINARY_MFJ]
 * @returns {number} - Marginal tax rate as decimal
 */
export function marginalRate(taxableIncome, brackets = TAX_BRACKETS_ORDINARY_MFJ) {
  for (const bracket of brackets) {
    if (taxableIncome <= bracket.upTo) {
      return bracket.rate;
    }
  }
  return brackets[brackets.length - 1].rate;
}

/**
 * Calculate total tax owed for a given taxable income.
 *
 * @param {number} taxableIncome - Taxable income after deductions
 * @param {Array<{rate: number, upTo: number}>} [brackets=TAX_BRACKETS_ORDINARY_MFJ]
 * @returns {number} - Total tax owed
 */
export function totalTax(taxableIncome, brackets = TAX_BRACKETS_ORDINARY_MFJ) {
  let tax = 0;
  let previousThreshold = 0;

  for (const bracket of brackets) {
    const bracketTop = bracket.upTo;
    const bracketBottom = previousThreshold;

    if (taxableIncome <= bracketBottom) break;

    const incomeInBracket = Math.min(taxableIncome, bracketTop) - bracketBottom;
    tax += incomeInBracket * bracket.rate;

    previousThreshold = bracketTop;

    if (taxableIncome <= bracketTop) break;
  }

  return tax;
}

/**
 * Calculate available conversion headroom before hitting a target marginal rate.
 *
 * @param {number} currentTaxableIncome - Current taxable income before conversion
 * @param {number} targetRate - Target marginal rate (e.g., 0.22 for 22% bracket)
 * @param {Array<{rate: number, upTo: number}>} [brackets=TAX_BRACKETS_ORDINARY_MFJ]
 * @returns {number} - Available headroom in dollars
 */
export function conversionHeadroom(currentTaxableIncome, targetRate, brackets = TAX_BRACKETS_ORDINARY_MFJ) {
  // Find the bracket ceiling for the target rate
  const targetBracket = brackets.find((b) => b.rate === targetRate);
  if (!targetBracket) return 0;

  const ceiling = targetBracket.upTo;
  return Math.max(0, ceiling - currentTaxableIncome);
}

/**
 * Check if adding ordinary income will push LTCG into a higher bracket.
 * Ordinary income and LTCG "stack" — ordinary fills brackets first, then LTCG.
 *
 * @param {number} ordinaryIncome - Ordinary taxable income (wages, conversions, etc.)
 * @param {number} ltcgIncome - Long-term capital gains income
 * @returns {{ ordinaryRate: number, ltcgRate: number, totalIncome: number, ltcgPushedTo20Pct: boolean }}
 */
export function stackingAnalysis(ordinaryIncome, ltcgIncome) {
  const ordinaryRate = marginalRate(ordinaryIncome, TAX_BRACKETS_ORDINARY_MFJ);
  const totalIncome = ordinaryIncome + ltcgIncome;

  // LTCG is taxed on the total income (ordinary + LTCG)
  const ltcgRate = marginalRate(totalIncome, LTCG_BRACKETS_MFJ);

  // Check if LTCG is pushed into the 20% bracket
  const ltcgPushedTo20Pct = ltcgRate === 0.20;

  return {
    ordinaryRate,
    ltcgRate,
    totalIncome,
    ltcgPushedTo20Pct,
  };
}
