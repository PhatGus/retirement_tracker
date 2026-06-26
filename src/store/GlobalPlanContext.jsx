/**
 * Global retirement plan context — single source of truth for contribution,
 * return rate assumptions, and retirement expenses across the entire app.
 *
 * All projections (Overview, Milestones, Cash Flow, Roth Ladder) read from this store.
 * Spending Freedom tab writes to this store via its levers.
 * Cash Flow tab manages retirement expenses which drive the dynamic retirement target.
 */

import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { loadGlobalPlan, saveGlobalPlan } from '../utils/globalPlanStorage.js';
import { DEFAULT_EXPENSE_CATEGORIES } from '../data/expenses.js';
import { OWNER_PROFILE } from '../data/accounts.js';
import { DEFAULT_ANNUAL_GIVING, DEFAULT_GIVING_START_AGE } from '../data/legacyConfig.js';
import { calculateFloorAtAge } from '../utils/retirementExpenses.js';

/**
 * Default global plan shape.
 * New spending model: category-based expenses with floor/ceiling dynamics.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const DEFAULT_GLOBAL_PLAN = {
  contributions: {
    monthlyInvested: 0,
    bonusInvested: 40_000,
    bonusMonth: 3, // March (bonus typically hits in March)
    redirectEndDate: '2027-03-01',
  },
  assumptions: {
    returnRateKey: 'actual', // 'conservative' | 'actual' | 'optimistic'
  },
  // NEW SPENDING MODEL
  expenseCategories: DEFAULT_EXPENSE_CATEGORIES, // Category-based spending floor
  spendingGrowthRate: 0.02, // 2% annual lifestyle growth (stacks on top of category inflation)
  spendingCeilingPct: 0.04, // 4% of portfolio value each year (dynamic ceiling)
  // END NEW SPENDING MODEL
  legacy: {
    annualGiving: DEFAULT_ANNUAL_GIVING,
    givingStartAge: DEFAULT_GIVING_START_AGE,
    givingType: 'daf', // 'daf' | 'direct'
    customLifestyleItems: [], // User-added lifestyle milestones
  },
  lifeEvents: [], // Life events for "Life in Retirement" tab
};

const GlobalPlanContext = createContext(null);

export function GlobalPlanProvider({ children }) {
  const [globalPlan, setGlobalPlan] = useState(() => loadGlobalPlan());

  // Persist to localStorage whenever plan changes
  useEffect(() => {
    saveGlobalPlan(globalPlan);
  }, [globalPlan]);

  // Derived values: retirement target driven by expense categories
  // retirementAnnualExpenses = spending floor at retirement age (NO growth rate applied)
  // retirementTarget = retirementAnnualExpenses × 25 (inverse of 4% SWR)
  const retirementAge = OWNER_PROFILE.retirementAge;
  const retirementAnnualExpenses = useMemo(() => {
    const categories = globalPlan.expenseCategories || DEFAULT_EXPENSE_CATEGORIES;
    return calculateFloorAtAge(categories, retirementAge, retirementAge);
  }, [globalPlan.expenseCategories, retirementAge]);

  const retirementTarget = useMemo(
    () => retirementAnnualExpenses * 25,
    [retirementAnnualExpenses]
  );

  const updateContributions = (updates) => {
    setGlobalPlan((prev) => ({
      ...prev,
      contributions: { ...prev.contributions, ...updates },
    }));
  };

  const updateAssumptions = (updates) => {
    setGlobalPlan((prev) => ({
      ...prev,
      assumptions: { ...prev.assumptions, ...updates },
    }));
  };

  const updateExpenses = (expenses) => {
    setGlobalPlan((prev) => ({
      ...prev,
      expenses,
    }));
  };

  const updateExpenseCategories = (categories) => {
    setGlobalPlan((prev) => ({
      ...prev,
      expenseCategories: categories,
    }));
  };

  const addExpenseCategory = (category) => {
    setGlobalPlan((prev) => ({
      ...prev,
      expenseCategories: [...(prev.expenseCategories || []), category],
    }));
  };

  const updateExpenseCategory = (categoryId, updates) => {
    setGlobalPlan((prev) => ({
      ...prev,
      expenseCategories: (prev.expenseCategories || []).map((cat) =>
        cat.id === categoryId ? { ...cat, ...updates } : cat
      ),
    }));
  };

  const removeExpenseCategory = (categoryId) => {
    setGlobalPlan((prev) => ({
      ...prev,
      expenseCategories: (prev.expenseCategories || []).filter((cat) => cat.id !== categoryId),
    }));
  };

  const updateSpendingLevers = (updates) => {
    setGlobalPlan((prev) => ({
      ...prev,
      ...updates, // { spendingGrowthRate, spendingCeilingPct }
    }));
  };

  const updateLegacy = (updates) => {
    setGlobalPlan((prev) => ({
      ...prev,
      legacy: { ...prev.legacy, ...updates },
    }));
  };

  const addCustomLifestyleItem = (item) => {
    setGlobalPlan((prev) => ({
      ...prev,
      legacy: {
        ...prev.legacy,
        customLifestyleItems: [...(prev.legacy?.customLifestyleItems || []), item],
      },
    }));
  };

  const removeCustomLifestyleItem = (itemId) => {
    setGlobalPlan((prev) => ({
      ...prev,
      legacy: {
        ...prev.legacy,
        customLifestyleItems: (prev.legacy?.customLifestyleItems || []).filter((item) => item.id !== itemId),
      },
    }));
  };

  const addLifeEvent = (event) => {
    setGlobalPlan((prev) => ({
      ...prev,
      lifeEvents: [...(prev.lifeEvents || []), event],
    }));
  };

  const updateLifeEvent = (eventId, updates) => {
    setGlobalPlan((prev) => ({
      ...prev,
      lifeEvents: (prev.lifeEvents || []).map((event) =>
        event.id === eventId ? { ...event, ...updates } : event
      ),
    }));
  };

  const removeLifeEvent = (eventId) => {
    setGlobalPlan((prev) => ({
      ...prev,
      lifeEvents: (prev.lifeEvents || []).filter((event) => event.id !== eventId),
    }));
  };

  const resetToDefaults = () => {
    setGlobalPlan(DEFAULT_GLOBAL_PLAN);
  };

  const value = {
    globalPlan,
    retirementAnnualExpenses,
    retirementTarget,
    updateContributions,
    updateAssumptions,
    updateExpenses,
    updateExpenseCategories,
    addExpenseCategory,
    updateExpenseCategory,
    removeExpenseCategory,
    updateSpendingLevers,
    updateLegacy,
    addCustomLifestyleItem,
    removeCustomLifestyleItem,
    addLifeEvent,
    updateLifeEvent,
    removeLifeEvent,
    resetToDefaults,
  };

  return <GlobalPlanContext.Provider value={value}>{children}</GlobalPlanContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useGlobalPlan() {
  const context = useContext(GlobalPlanContext);
  if (!context) {
    throw new Error('useGlobalPlan must be used within GlobalPlanProvider');
  }
  return context;
}
