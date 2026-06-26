/**
 * Global plan persistence and migration.
 *
 * Migrates from retirement-tracker:paycheck-plan:v2 to retirement-tracker:global-plan:v1.
 * The new model lifts Spending Freedom inputs to app-level so all tabs share the same
 * contribution and return rate assumptions.
 */

import { DEFAULT_GLOBAL_PLAN } from '../store/GlobalPlanContext.jsx';
import { safeNum } from './formatters.js';

const STORAGE_KEY = 'retirement-tracker:global-plan:v1';
const LEGACY_KEY_V2 = 'retirement-tracker:paycheck-plan:v2';
const LEGACY_KEY_V1 = 'retirement-tracker:paycheck-plan:v1';

/**
 * Safe localStorage wrapper (handles SecurityError, QuotaExceededError).
 */
function safeGetItem(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemoveItem(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // no-op
  }
}

/**
 * Migrate from legacy paycheck plan v2 to global plan v1.
 *
 * Maps:
 * - monthlyInvested → contributions.monthlyInvested
 * - bonusInvested → contributions.bonusInvested
 * - redirectEndDate → contributions.redirectEndDate
 * - returnRateKey → assumptions.returnRateKey
 *
 * New fields get defaults:
 * - expenseCategories, spendingGrowthRate, spendingCeilingPct → from DEFAULT_GLOBAL_PLAN
 * - legacy, lifeEvents → from DEFAULT_GLOBAL_PLAN
 *
 * Drops: monthlyPostExpenseSurplus, bonusGross, bonusTaxRate, allocations (display-only state)
 */
function migrateFromV2(v2Data) {
  return {
    contributions: {
      monthlyInvested: safeNum(v2Data.monthlyInvested) || DEFAULT_GLOBAL_PLAN.contributions.monthlyInvested,
      bonusInvested: safeNum(v2Data.bonusInvested) || DEFAULT_GLOBAL_PLAN.contributions.bonusInvested,
      bonusMonth: DEFAULT_GLOBAL_PLAN.contributions.bonusMonth, // Not in v2, use default
      redirectEndDate: v2Data.redirectEndDate ?? DEFAULT_GLOBAL_PLAN.contributions.redirectEndDate,
    },
    assumptions: {
      returnRateKey: v2Data.returnRateKey ?? DEFAULT_GLOBAL_PLAN.assumptions.returnRateKey,
    },
    expenseCategories: DEFAULT_GLOBAL_PLAN.expenseCategories,
    spendingGrowthRate: DEFAULT_GLOBAL_PLAN.spendingGrowthRate,
    spendingCeilingPct: DEFAULT_GLOBAL_PLAN.spendingCeilingPct,
    legacy: DEFAULT_GLOBAL_PLAN.legacy,
    lifeEvents: DEFAULT_GLOBAL_PLAN.lifeEvents,
  };
}

/**
 * Load global plan from localStorage with automatic migration.
 */
export function loadGlobalPlan() {
  // Try loading v1 global plan
  const raw = safeGetItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      // Merge with defaults to handle any missing keys from schema evolution
      // Apply defensive parsing to all numeric values
      const contributions = parsed.contributions || {};

      // Parse expense categories with defensive numeric parsing
      const expenseCategories = (parsed.expenseCategories || DEFAULT_GLOBAL_PLAN.expenseCategories).map((cat) => ({
        ...cat,
        annualAmount: safeNum(cat.annualAmount) || 0,
        inflationRate: safeNum(cat.inflationRate) || 0,
        startAge: safeNum(cat.startAge) || 50,
        endAge: cat.endAge === null ? null : safeNum(cat.endAge) || null,
      }));

      // Parse legacy data with defensive numeric parsing
      const legacy = parsed.legacy || {};
      const parsedLegacy = {
        annualGiving: safeNum(legacy.annualGiving) || DEFAULT_GLOBAL_PLAN.legacy.annualGiving,
        givingStartAge: safeNum(legacy.givingStartAge) || DEFAULT_GLOBAL_PLAN.legacy.givingStartAge,
        givingType: legacy.givingType ?? DEFAULT_GLOBAL_PLAN.legacy.givingType,
        customLifestyleItems: (legacy.customLifestyleItems || []).map((item) => ({
          ...item,
          cost: safeNum(item.cost) || 0,
          age: safeNum(item.age) || 50,
        })),
      };

      // Parse life events with defensive numeric parsing
      const lifeEvents = (parsed.lifeEvents || []).map((event) => ({
        ...event,
        oneTimeCost: safeNum(event.oneTimeCost) || 0,
        annualCost: safeNum(event.annualCost) || 0,
        startAge: safeNum(event.startAge) || 50,
        endAge: event.endAge === null ? null : safeNum(event.endAge) || null,
      }));

      return {
        contributions: {
          monthlyInvested: safeNum(contributions.monthlyInvested) || DEFAULT_GLOBAL_PLAN.contributions.monthlyInvested,
          bonusInvested: safeNum(contributions.bonusInvested) || DEFAULT_GLOBAL_PLAN.contributions.bonusInvested,
          bonusMonth: safeNum(contributions.bonusMonth) || DEFAULT_GLOBAL_PLAN.contributions.bonusMonth,
          redirectEndDate: contributions.redirectEndDate ?? DEFAULT_GLOBAL_PLAN.contributions.redirectEndDate,
        },
        assumptions: { ...DEFAULT_GLOBAL_PLAN.assumptions, ...(parsed.assumptions || {}) },
        expenseCategories,
        spendingGrowthRate: safeNum(parsed.spendingGrowthRate) ?? DEFAULT_GLOBAL_PLAN.spendingGrowthRate,
        spendingCeilingPct: safeNum(parsed.spendingCeilingPct) ?? DEFAULT_GLOBAL_PLAN.spendingCeilingPct,
        legacy: parsedLegacy,
        lifeEvents,
      };
    } catch {
      // Parse error, fall through to migration/defaults
    }
  }

  // Try migrating from v2 paycheck plan
  const v2Raw = safeGetItem(LEGACY_KEY_V2);
  if (v2Raw) {
    try {
      const v2Data = JSON.parse(v2Raw);
      const migrated = migrateFromV2(v2Data);
      // Save migrated data
      saveGlobalPlan(migrated);
      // Clean up old keys
      safeRemoveItem(LEGACY_KEY_V2);
      safeRemoveItem(LEGACY_KEY_V1);
      return migrated;
    } catch {
      // Migration failed, use defaults
    }
  }

  // Clean up any legacy keys
  safeRemoveItem(LEGACY_KEY_V1);
  safeRemoveItem(LEGACY_KEY_V2);

  return DEFAULT_GLOBAL_PLAN;
}

/**
 * Save global plan to localStorage.
 */
export function saveGlobalPlan(plan) {
  const serialized = JSON.stringify(plan);
  safeSetItem(STORAGE_KEY, serialized);
}

/**
 * Clear global plan from localStorage (for testing/reset).
 */
export function clearGlobalPlan() {
  safeRemoveItem(STORAGE_KEY);
}
