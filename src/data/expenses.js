/**
 * Default retirement expense categories for the new spending model.
 * Each category represents a spending floor — minimum needed to live well.
 *
 * Structure:
 * - id: unique identifier
 * - label: category name (editable by user)
 * - annualAmount: annual cost in today's dollars
 * - startAge: when this expense begins (default 50 = retirement age)
 * - endAge: when this expense ends (null = permanent)
 * - inflationRate: annual inflation rate (decimal, e.g. 0.025 = 2.5%/yr)
 * - category: 'essential' | 'lifestyle' | 'education' | 'giving' | 'custom'
 */
export const DEFAULT_EXPENSE_CATEGORIES = [
  { id: 'housing', label: 'Housing & utilities', annualAmount: 36000, startAge: 50, endAge: null, inflationRate: 0.025, category: 'essential' },
  { id: 'food', label: 'Food & dining', annualAmount: 24000, startAge: 50, endAge: null, inflationRate: 0.025, category: 'essential' },
  { id: 'healthcare', label: 'Healthcare', annualAmount: 24000, startAge: 50, endAge: null, inflationRate: 0.05, category: 'essential' },
  { id: 'travel', label: 'Travel', annualAmount: 30000, startAge: 50, endAge: null, inflationRate: 0.025, category: 'lifestyle' },
  { id: 'cars', label: 'Cars & transport', annualAmount: 18000, startAge: 50, endAge: null, inflationRate: 0.025, category: 'lifestyle' },
  { id: 'vivian-college', label: 'College — Vivian', annualAmount: 60000, startAge: 50, endAge: 53, inflationRate: 0, category: 'education' },
  { id: 'isla-college', label: 'College — Isla', annualAmount: 60000, startAge: 52, endAge: 55, inflationRate: 0, category: 'education' },
  { id: 'personal', label: 'Personal & misc', annualAmount: 24000, startAge: 50, endAge: null, inflationRate: 0.025, category: 'lifestyle' },
];

/**
 * Legacy expense structure for backwards compatibility with Cash Flow tab.
 * TODO: Migrate Cash Flow tab to use DEFAULT_EXPENSE_CATEGORIES or deprecate tab.
 */
export const DEFAULT_EXPENSES = [
  { id: 'lifestyle',      label: 'Lifestyle (credit cards)',    amount: 82226.76, startAge: 50, endAge: null, repeatEvery: null, annualIncrease: 0.025 },
  { id: 'health-private', label: 'Health insurance (private)',  amount: 25000,    startAge: 50, endAge: 64,   repeatEvery: null, annualIncrease: 0.05  },
  { id: 'vacation',       label: 'Vacation',                    amount: 40000,    startAge: 50, endAge: null, repeatEvery: null, annualIncrease: 0.025 },
  { id: 'home-insurance', label: 'Home insurance',              amount: 5000,     startAge: 50, endAge: null, repeatEvery: null, annualIncrease: 0.03  },
  { id: 'car-insurance',  label: 'Car insurance',               amount: 1304,     startAge: 50, endAge: null, repeatEvery: null, annualIncrease: 0.03  },
  { id: 'scott-car',      label: 'New car (Scott)',             amount: 60000,    startAge: 54, endAge: null, repeatEvery: 5,    annualIncrease: 0     },
  { id: 'jen-car',        label: 'New car (Jen)',               amount: 60000,    startAge: 55, endAge: null, repeatEvery: 5,    annualIncrease: 0     },
  { id: 'vivian-college', label: 'Vivian — college',            amount: 64000,    startAge: 50, endAge: 53,   repeatEvery: null, annualIncrease: 0     },
  { id: 'isla-college',   label: 'Isla — college',              amount: 64000,    startAge: 52, endAge: 55,   repeatEvery: null, annualIncrease: 0     },
];
