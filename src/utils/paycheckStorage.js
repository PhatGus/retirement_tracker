/**
 * Persistence for Spending Freedom planning inputs.
 *
 * CLAUDE.md generally prohibits localStorage, but this module is the carved-out
 * exception (see CLAUDE.md "DO NOT" section): these are user planning configs,
 * not financial truth-of-record. Versioned key so we can migrate cleanly.
 *
 * V2 (May 2026): Ground truth monthly surplus model replaces gross salary input.
 */

import { DEFAULT_PAYCHECK_PLAN } from '../data/spendingFreedomConfig.js';

const STORAGE_KEY_V2 = 'retirement-tracker:paycheck-plan:v2';
const STORAGE_KEY_V1 = 'retirement-tracker:paycheck-plan:v1';

// localStorage may be undefined (SSR) or throw (privacy mode, quota errors).
// Treat all failures as "fall back to defaults" — these are convenience values.
function safeGetItem(key) {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSetItem(key, value) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    // ignore — defaults will be used next load
  }
}

function safeRemoveItem(key) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

/**
 * Load the persisted plan, merged with defaults for any missing fields.
 * Clears v1 storage on first v2 load to ensure clean migration.
 * @returns {typeof DEFAULT_PAYCHECK_PLAN}
 */
export function loadPaycheckPlan() {
  // Clear v1 if it exists (one-time migration)
  if (safeGetItem(STORAGE_KEY_V1)) {
    safeRemoveItem(STORAGE_KEY_V1);
  }

  const raw = safeGetItem(STORAGE_KEY_V2);
  if (!raw) return { ...DEFAULT_PAYCHECK_PLAN };
  try {
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_PAYCHECK_PLAN, ...parsed };
  } catch {
    return { ...DEFAULT_PAYCHECK_PLAN };
  }
}

/**
 * Persist the current plan. Failures (quota, disabled storage) are silent.
 * @param {typeof DEFAULT_PAYCHECK_PLAN} plan
 */
export function savePaycheckPlan(plan) {
  safeSetItem(STORAGE_KEY_V2, JSON.stringify(plan));
}

/** Clear the persisted plan so the next load returns defaults. */
export function resetPaycheckPlan() {
  safeRemoveItem(STORAGE_KEY_V2);
  safeRemoveItem(STORAGE_KEY_V1); // Also clear v1 if present
}

export const PAYCHECK_PLAN_STORAGE_KEY = STORAGE_KEY_V2;
