/**
 * Configuration for Legacy & Lifestyle feature.
 * Default costs for lifestyle milestones, giving targets, and projection ranges.
 */

/**
 * Pre-built lifestyle milestone templates with purchase costs and annual carrying costs.
 * Users can add custom items that persist to localStorage.
 */
export const DEFAULT_LIFESTYLE_MILESTONES = [
  {
    id: 'lake-house',
    label: 'Lake house',
    purchaseCost: 800_000,
    annualCarryCost: 25_000,
    category: 'property',
    description: 'Waterfront property with dock and maintenance',
  },
  {
    id: 'boat',
    label: 'Boat',
    purchaseCost: 150_000,
    annualCarryCost: 15_000,
    category: 'recreation',
    description: 'Purchase, slip fees, maintenance, insurance',
  },
  {
    id: 'first-class',
    label: 'Always fly first class',
    purchaseCost: 0,
    annualCarryCost: 20_000,
    category: 'travel',
    description: 'Upgrade cost above economy for all flights',
  },
  {
    id: 'europe-trip',
    label: 'Annual Europe trip',
    purchaseCost: 0,
    annualCarryCost: 30_000,
    category: 'travel',
    description: 'Above baseline vacation budget',
  },
  {
    id: 'private-school',
    label: 'Private school (both girls)',
    purchaseCost: 0,
    annualCarryCost: 60_000,
    category: 'education',
    description: 'Tuition for Vivian and Isla',
  },
];

/**
 * Default annual giving target for charitable contributions or DAF.
 */
export const DEFAULT_ANNUAL_GIVING = 50_000;

/**
 * Default age to start annual giving (after retirement).
 */
export const DEFAULT_GIVING_START_AGE = 60;

/**
 * Age range for wealth projections (from retirement to late life).
 */
export const LEGACY_PROJECTION_START_AGE = 50;
export const LEGACY_PROJECTION_END_AGE = 90;

/**
 * Milestone ages for wealth table display.
 */
export const WEALTH_TABLE_AGES = [60, 65, 70, 75, 80, 85, 90];

/**
 * Safe withdrawal rate for inheritance income calculations.
 */
export const INHERITANCE_SWR = 0.04;

/**
 * Number of daughters for inheritance splitting.
 */
export const NUMBER_OF_HEIRS = 2;

/**
 * Lifestyle milestone category display configuration.
 */
export const MILESTONE_CATEGORIES = {
  property: { label: 'Property', color: 'bg-blue-100 text-blue-800' },
  recreation: { label: 'Recreation', color: 'bg-green-100 text-green-800' },
  travel: { label: 'Travel', color: 'bg-purple-100 text-purple-800' },
  education: { label: 'Education', color: 'bg-amber-100 text-amber-800' },
  custom: { label: 'Custom', color: 'bg-gray-100 text-gray-800' },
};

/**
 * Giving type options (display only in v1, no math difference).
 */
export const GIVING_TYPES = {
  daf: { key: 'daf', label: 'Donor Advised Fund', description: 'Tax-advantaged charitable giving vehicle' },
  direct: { key: 'direct', label: 'Direct giving', description: 'Donations directly to organizations' },
};
