/**
 * Tax constants and utility functions.
 * Update annually: contribution limits, brackets, phase-outs.
 * Last updated: 2025 tax year.
 */

// ---------------------------------------------------------------------------
// Contribution limits (2025)
// ---------------------------------------------------------------------------

export const CONTRIBUTION_LIMITS = {
  '401k': { base: 23500, catchUpAt50: 7500, catchUp60to63: 11250 },
  'Traditional IRA': { base: 7000, catchUpAt50: 1000 },
  'Roth IRA': { base: 7000, catchUpAt50: 1000 },
  HSA: { base: 8550, catchUpAt55: 1000 },
};

/** Roth IRA MAGI phase-out range for Married Filing Jointly (2025) */
export const ROTH_PHASEOUT_MFJ = { low: 236000, high: 246000 };

// ---------------------------------------------------------------------------
// Long-term capital gains brackets (2025, Married Filing Jointly)
// ---------------------------------------------------------------------------

export const LTCG_BRACKETS_MFJ = [
  { rate: 0, maxIncome: 94050 },
  { rate: 0.15, maxIncome: 583750 },
  { rate: 0.2, maxIncome: Infinity },
];

/** Net Investment Income Tax surtax threshold (MFJ) */
export const NIIT_THRESHOLD_MFJ = 250000;
export const NIIT_RATE = 0.038;

// ---------------------------------------------------------------------------
// Early withdrawal penalties
// ---------------------------------------------------------------------------

/** Standard early withdrawal penalty for 401k / Traditional IRA before 59.5 */
export const EARLY_WITHDRAWAL_PENALTY = 0.1;

/** HSA non-medical withdrawal penalty before age 65 */
export const HSA_NONMEDICAL_PENALTY = 0.2;

/** Age at which standard early withdrawal penalties no longer apply */
export const PENALTY_FREE_AGE = 59.5;

/** Age at which HSA penalty no longer applies for non-medical withdrawals */
export const HSA_PENALTY_FREE_AGE = 65;

// ---------------------------------------------------------------------------
// Social Security
// ---------------------------------------------------------------------------

export const SS_FULL_RETIREMENT_AGE = 67;
export const SS_EARLY_CLAIM_AGE = 62;
export const SS_EARLY_CLAIM_REDUCTION = 0.3;
export const SS_DELAYED_CREDIT_RATE = 0.08;
export const SS_MAX_DELAY_AGE = 70;

// ---------------------------------------------------------------------------
// Utility functions
// ---------------------------------------------------------------------------

/**
 * Look up the long-term capital gains rate for a given income level (MFJ).
 *
 * @param {number} income - Taxable income in dollars
 * @returns {number} LTCG rate as a decimal (0, 0.15, or 0.2)
 */
export function ltcgRate(income) {
  const bracket = LTCG_BRACKETS_MFJ.find((b) => income <= b.maxIncome);
  return bracket ? bracket.rate : 0.2;
}

/**
 * Calculate early withdrawal penalty for a Traditional IRA or 401k distribution.
 * Returns 0 if age >= 59.5.
 *
 * @param {number} amount - Gross distribution amount in dollars
 * @param {number} age - Owner's age at time of distribution
 * @returns {number} Penalty amount in dollars
 */
export function earlyWithdrawalPenalty(amount, age) {
  if (age >= PENALTY_FREE_AGE) return 0;
  return amount * EARLY_WITHDRAWAL_PENALTY;
}

/**
 * Calculate HSA early withdrawal penalty for non-medical distributions.
 * 20% penalty applies before age 65; no penalty at or after 65.
 *
 * @param {number} amount - Distribution amount in dollars
 * @param {number} age - Owner's age at time of distribution
 * @param {boolean} [isMedical=false] - Whether the distribution is for qualified medical expenses
 * @returns {number} Penalty amount in dollars
 */
export function hsaPenalty(amount, age, isMedical = false) {
  if (isMedical) return 0;
  if (age >= HSA_PENALTY_FREE_AGE) return 0;
  return amount * HSA_NONMEDICAL_PENALTY;
}

/**
 * Determine whether Roth IRA earnings are accessible penalty-free.
 * Requires owner age >= 59.5 AND the account to be at least 5 years old.
 *
 * @param {number} age - Owner's current age
 * @param {number} accountAgeYears - Years since first Roth contribution
 * @returns {{ accessible: boolean, reason: string }}
 */
export function rothEarningsAccess(age, accountAgeYears) {
  if (age < PENALTY_FREE_AGE) {
    return { accessible: false, reason: 'Owner must be 59.5 or older' };
  }
  if (accountAgeYears < 5) {
    return { accessible: false, reason: 'Account must be at least 5 years old (5-year rule)' };
  }
  return { accessible: true, reason: 'Penalty-free access — age and seasoning requirements met' };
}

/**
 * Look up the annual contribution limit for an account type at a given age.
 *
 * @param {'401k'|'Traditional IRA'|'Roth IRA'|'HSA'} accountType
 * @param {number} age - Owner's age during the contribution year
 * @returns {number} Maximum annual contribution in dollars
 */
export function contributionLimit(accountType, age) {
  const limits = CONTRIBUTION_LIMITS[accountType];
  if (!limits) return 0;

  let total = limits.base;

  if (accountType === '401k') {
    if (age >= 60 && age <= 63 && limits.catchUp60to63 != null) {
      total += limits.catchUp60to63;
    } else if (age >= 50 && limits.catchUpAt50 != null) {
      total += limits.catchUpAt50;
    }
  } else if (accountType === 'HSA') {
    if (age >= 55 && limits.catchUpAt55 != null) {
      total += limits.catchUpAt55;
    }
  } else {
    // Traditional IRA / Roth IRA
    if (age >= 50 && limits.catchUpAt50 != null) {
      total += limits.catchUpAt50;
    }
  }

  return total;
}

/**
 * Determine whether NIIT applies and calculate the surtax.
 *
 * @param {number} netInvestmentIncome - Net investment income in dollars
 * @param {number} magi - Modified Adjusted Gross Income in dollars (MFJ)
 * @returns {number} NIIT surtax in dollars
 */
export function niitSurtax(netInvestmentIncome, magi) {
  if (magi <= NIIT_THRESHOLD_MFJ) return 0;
  const excessIncome = magi - NIIT_THRESHOLD_MFJ;
  return Math.min(netInvestmentIncome, excessIncome) * NIIT_RATE;
}
