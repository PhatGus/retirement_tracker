import { describe, it, expect } from 'vitest';
import {
  ltcgRate,
  earlyWithdrawalPenalty,
  hsaPenalty,
  rothEarningsAccess,
  contributionLimit,
  niitSurtax,
  EARLY_WITHDRAWAL_PENALTY,
  HSA_NONMEDICAL_PENALTY,
  CONTRIBUTION_LIMITS,
} from '../utils/tax.js';

describe('ltcgRate', () => {
  it('returns 0% for income under threshold ($94,050 MFJ 2025)', () => {
    expect(ltcgRate(80000)).toBe(0);
  });

  it('returns 0% at exactly the 0% threshold', () => {
    expect(ltcgRate(94050)).toBe(0);
  });

  it('returns 15% for mid-range income', () => {
    expect(ltcgRate(200000)).toBe(0.15);
  });

  it('returns 15% just above 0% bracket', () => {
    expect(ltcgRate(94051)).toBe(0.15);
  });

  it('returns 20% for high income (above $583,750 MFJ)', () => {
    expect(ltcgRate(600000)).toBe(0.2);
  });

  it('returns 20% at exactly the top threshold', () => {
    expect(ltcgRate(583751)).toBe(0.2);
  });
});

describe('earlyWithdrawalPenalty', () => {
  it('applies 10% penalty before age 59.5', () => {
    expect(earlyWithdrawalPenalty(100000, 50)).toBeCloseTo(10000, 2);
  });

  it('applies 10% penalty at age 40', () => {
    expect(earlyWithdrawalPenalty(50000, 40)).toBeCloseTo(5000, 2);
  });

  it('returns 0 penalty at exactly age 59.5', () => {
    expect(earlyWithdrawalPenalty(100000, 59.5)).toBe(0);
  });

  it('returns 0 penalty after age 59.5', () => {
    expect(earlyWithdrawalPenalty(100000, 65)).toBe(0);
  });

  it('matches EARLY_WITHDRAWAL_PENALTY constant (10%)', () => {
    const amount = 200000;
    expect(earlyWithdrawalPenalty(amount, 45)).toBe(amount * EARLY_WITHDRAWAL_PENALTY);
  });
});

describe('hsaPenalty', () => {
  it('applies 20% penalty for non-medical withdrawal before age 65', () => {
    expect(hsaPenalty(10000, 50, false)).toBeCloseTo(2000, 2);
  });

  it('returns 0 for qualified medical expenses at any age', () => {
    expect(hsaPenalty(10000, 40, true)).toBe(0);
    expect(hsaPenalty(10000, 60, true)).toBe(0);
  });

  it('returns 0 for non-medical withdrawal at age 65 or older', () => {
    expect(hsaPenalty(10000, 65, false)).toBe(0);
    expect(hsaPenalty(10000, 70, false)).toBe(0);
  });

  it('matches HSA_NONMEDICAL_PENALTY constant (20%)', () => {
    const amount = 5000;
    expect(hsaPenalty(amount, 50, false)).toBe(amount * HSA_NONMEDICAL_PENALTY);
  });
});

describe('rothEarningsAccess', () => {
  it('blocks access before age 59.5', () => {
    const result = rothEarningsAccess(50, 10);
    expect(result.accessible).toBe(false);
    expect(result.reason).toMatch(/59.5/);
  });

  it('blocks access when account is under 5 years old', () => {
    const result = rothEarningsAccess(60, 3);
    expect(result.accessible).toBe(false);
    expect(result.reason).toMatch(/5-year/);
  });

  it('allows access when age >= 59.5 and account >= 5 years', () => {
    const result = rothEarningsAccess(60, 5);
    expect(result.accessible).toBe(true);
  });

  it('blocks access at exactly 59.5 minus epsilon', () => {
    const result = rothEarningsAccess(59, 10);
    expect(result.accessible).toBe(false);
  });

  it('allows access at exactly 59.5 with 5-year-old account', () => {
    const result = rothEarningsAccess(59.5, 5);
    expect(result.accessible).toBe(true);
  });
});

describe('contributionLimit', () => {
  it('returns base 401k limit for age under 50', () => {
    expect(contributionLimit('401k', 40)).toBe(CONTRIBUTION_LIMITS['401k'].base);
  });

  it('returns base + catch-up for 401k at age 50', () => {
    const expected = CONTRIBUTION_LIMITS['401k'].base + CONTRIBUTION_LIMITS['401k'].catchUpAt50;
    expect(contributionLimit('401k', 50)).toBe(expected);
  });

  it('returns enhanced catch-up for 401k ages 60–63', () => {
    const expected = CONTRIBUTION_LIMITS['401k'].base + CONTRIBUTION_LIMITS['401k'].catchUp60to63;
    expect(contributionLimit('401k', 61)).toBe(expected);
    expect(contributionLimit('401k', 63)).toBe(expected);
  });

  it('returns base IRA limit for age under 50', () => {
    expect(contributionLimit('Traditional IRA', 40)).toBe(CONTRIBUTION_LIMITS['Traditional IRA'].base);
  });

  it('returns base + catch-up for IRA at age 50', () => {
    const expected =
      CONTRIBUTION_LIMITS['Traditional IRA'].base + CONTRIBUTION_LIMITS['Traditional IRA'].catchUpAt50;
    expect(contributionLimit('Traditional IRA', 50)).toBe(expected);
  });

  it('returns base Roth IRA limit for age under 50', () => {
    expect(contributionLimit('Roth IRA', 35)).toBe(CONTRIBUTION_LIMITS['Roth IRA'].base);
  });

  it('returns base + catch-up for Roth IRA at age 55', () => {
    const expected = CONTRIBUTION_LIMITS['Roth IRA'].base + CONTRIBUTION_LIMITS['Roth IRA'].catchUpAt50;
    expect(contributionLimit('Roth IRA', 55)).toBe(expected);
  });

  it('returns base HSA limit for age under 55', () => {
    expect(contributionLimit('HSA', 40)).toBe(CONTRIBUTION_LIMITS['HSA'].base);
  });

  it('returns base + catch-up for HSA at age 55', () => {
    const expected = CONTRIBUTION_LIMITS['HSA'].base + CONTRIBUTION_LIMITS['HSA'].catchUpAt55;
    expect(contributionLimit('HSA', 55)).toBe(expected);
  });

  it('returns 0 for unknown account type', () => {
    expect(contributionLimit('Unknown', 40)).toBe(0);
  });
});

describe('niitSurtax', () => {
  it('returns 0 when MAGI is below threshold', () => {
    expect(niitSurtax(50000, 200000)).toBe(0);
  });

  it('calculates surtax on investment income above threshold', () => {
    // MAGI $300k, threshold $250k, excess $50k; NII $60k → taxed on min($60k, $50k) = $50k
    expect(niitSurtax(60000, 300000)).toBeCloseTo(50000 * 0.038, 4);
  });

  it('caps surtax at net investment income amount', () => {
    // NII $10k, excess $200k → taxed on $10k
    expect(niitSurtax(10000, 450000)).toBeCloseTo(10000 * 0.038, 4);
  });
});
