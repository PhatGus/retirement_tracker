/**
 * Configuration for the Spending Freedom feature.
 * "Accessible" balance = sum of accounts usable before age 59.5 without penalty:
 * Taxable Brokerage + Crypto + Options. Retirement accounts are excluded.
 */

export const ACCESSIBLE_ACCOUNT_TYPES = ['Taxable Brokerage', 'Crypto', 'Options'];

/**
 * Checkpoint ages for tracking progress toward retirement.
 * These ages were chosen as meaningful milestones in the 37→50 journey.
 */
export const CHECKPOINT_AGES = [40, 43, 46, 48, 50];

/**
 * Return-rate scenarios. Base = trailing average since 10/2023.
 * Conservative is the downside toggle for stress-testing the gauge.
 */
export const RETURN_RATE_OPTIONS = {
  base: { key: 'base', label: '15% (actual)', value: 0.15 },
  conservative: { key: 'conservative', label: '12% (conservative)', value: 0.12 },
};

/** Status classification thresholds (ratio of projected / target). */
export const STATUS_THRESHOLDS = {
  greenMin: 1.0,
  yellowMin: 0.9,
};

/** Month (1-12) when the annual bonus is paid. */
export const BONUS_MONTH = 3;

/**
 * Effective tax rate options for bonus calculations.
 * Includes federal supplemental withholding + state estimate.
 */
export const BONUS_TAX_RATE_OPTIONS = [
  { value: 0.30, label: '30%', description: 'Lower end (supplemental rate)' },
  { value: 0.35, label: '35%', description: 'Default blended estimate' },
  { value: 0.37, label: '37%', description: 'Top federal bracket' },
  { value: 0.40, label: '40%', description: 'Conservative (top + state)' },
];

/**
 * Allocation category options with display colors.
 */
export const ALLOCATION_CATEGORIES = {
  invest: { label: 'Invest', color: 'bg-emerald-100 text-emerald-800' },
  fixed: { label: 'Fixed', color: 'bg-blue-100 text-blue-800' },
  saving: { label: 'Saving', color: 'bg-purple-100 text-purple-800' },
  home: { label: 'Home', color: 'bg-orange-100 text-orange-800' },
  travel: { label: 'Travel', color: 'bg-cyan-100 text-cyan-800' },
  lifestyle: { label: 'Lifestyle', color: 'bg-pink-100 text-pink-800' },
};

/**
 * Default planning inputs. Overridden by user via PaycheckLevers and
 * persisted to localStorage under the versioned key in paycheckStorage.js.
 *
 * V2 model: ground truth monthly surplus replaces gross salary.
 * V2.1: Itemized allocation layer for tracking where spend goes.
 */
export const DEFAULT_PAYCHECK_PLAN = {
  monthlyPostExpenseSurplus: 2_000,  // $ left after mortgage + CC + bills
  bonusGross: 115_000,                // gross annual bonus
  bonusTaxRate: 0.35,                 // effective rate on bonus (editable)
  bonusInvested: 40_000,              // $ of net bonus → investments
  monthlyInvested: 0,                 // $ of monthly surplus → investments
  returnRateKey: 'actual',
  redirectEndDate: '2027-03-01',
  monthlyAllocations: [],             // Itemized monthly spend allocations
  bonusAllocations: [],               // Itemized bonus spend allocations
};
