import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadPaycheckPlan,
  savePaycheckPlan,
  resetPaycheckPlan,
  PAYCHECK_PLAN_STORAGE_KEY,
} from '../utils/paycheckStorage.js';
import { DEFAULT_PAYCHECK_PLAN } from '../data/spendingFreedomConfig.js';

describe('paycheckStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns defaults when nothing is stored', () => {
    expect(loadPaycheckPlan()).toEqual(DEFAULT_PAYCHECK_PLAN);
  });

  it('round-trips a saved plan', () => {
    const plan = { ...DEFAULT_PAYCHECK_PLAN, salary: 250_000, bonusContributionAnnual: 60_000 };
    savePaycheckPlan(plan);
    expect(loadPaycheckPlan()).toEqual(plan);
  });

  it('merges saved partial data with defaults', () => {
    localStorage.setItem(PAYCHECK_PLAN_STORAGE_KEY, JSON.stringify({ salary: 300_000 }));
    const loaded = loadPaycheckPlan();
    expect(loaded.salary).toBe(300_000);
    expect(loaded.bonus).toBe(DEFAULT_PAYCHECK_PLAN.bonus);
    expect(loaded.returnRateKey).toBe(DEFAULT_PAYCHECK_PLAN.returnRateKey);
  });

  it('returns defaults if stored value is invalid JSON', () => {
    localStorage.setItem(PAYCHECK_PLAN_STORAGE_KEY, 'not-json-at-all');
    expect(loadPaycheckPlan()).toEqual(DEFAULT_PAYCHECK_PLAN);
  });

  it('reset clears the stored plan', () => {
    savePaycheckPlan({ ...DEFAULT_PAYCHECK_PLAN, salary: 999_999 });
    resetPaycheckPlan();
    expect(loadPaycheckPlan()).toEqual(DEFAULT_PAYCHECK_PLAN);
  });
});
