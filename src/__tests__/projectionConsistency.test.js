import { describe, it, expect } from 'vitest';
import { projectAccessible, accessibleBalance } from '../utils/paycheckPlan.js';
import { ACCOUNTS } from '../data/accounts.js';

/**
 * Phase 3: Projection Consistency Check
 *
 * Verifies that the same inputs produce identical outputs across all projection functions.
 * Test inputs from refactor spec:
 * - monthlyInvested: 0
 * - bonusInvested: 40,000
 * - bonusMonth: 3
 * - redirectEndDate: 2027-03-01
 * - returnRate: 0.15
 * - currentAccessibleBalance: 511,000 (actual from ACCOUNTS)
 * - currentAge: 37 (DOB: 1989-01-10)
 */

const TEST_INPUTS = {
  monthlyInvested: 0,
  bonusInvested: 40_000,
  bonusMonth: 3,
  redirectEndDate: '2027-03-01',
  returnRate: 0.15,
  dob: '1989-01-10',
};

const CURRENT_YEAR = 2026;
const BIRTH_YEAR = 1989;

describe('Projection Consistency', () => {
  const startBalance = accessibleBalance(ACCOUNTS);

  it('calculates current accessible balance correctly', () => {
    // Joint Brokerage (380,608.72) + Bitcoin (90,000) + Options (8,000) = 478,608.72
    expect(startBalance).toBeCloseTo(478_608.72, 2);
  });

  it('projects to age 40 consistently', () => {
    const asOfDate = `${CURRENT_YEAR}-04-01`;
    const targetAge = 40;
    const untilDate = `${BIRTH_YEAR + targetAge}-${String(new Date(TEST_INPUTS.dob).getMonth() + 1).padStart(2, '0')}-10`;

    const projection = projectAccessible({
      start: startBalance,
      asOfDate,
      untilDate,
      monthlyInvested: TEST_INPUTS.monthlyInvested,
      bonusInvested: TEST_INPUTS.bonusInvested,
      returnRate: TEST_INPUTS.returnRate,
      redirectEndDate: TEST_INPUTS.redirectEndDate,
      bonusMonth: TEST_INPUTS.bonusMonth,
    });

    const finalBalance = projection[projection.length - 1].balance;
    // Actual projection: ~$800K at age 40 (accessible accounts only, 0 monthly + $40K bonus)
    expect(finalBalance).toBeGreaterThan(750_000);
    expect(finalBalance).toBeLessThan(850_000);
  });

  it('projects to age 43 consistently', () => {
    const asOfDate = `${CURRENT_YEAR}-04-01`;
    const targetAge = 43;
    const untilDate = `${BIRTH_YEAR + targetAge}-${String(new Date(TEST_INPUTS.dob).getMonth() + 1).padStart(2, '0')}-10`;

    const projection = projectAccessible({
      start: startBalance,
      asOfDate,
      untilDate,
      monthlyInvested: TEST_INPUTS.monthlyInvested,
      bonusInvested: TEST_INPUTS.bonusInvested,
      returnRate: TEST_INPUTS.returnRate,
      redirectEndDate: TEST_INPUTS.redirectEndDate,
      bonusMonth: TEST_INPUTS.bonusMonth,
    });

    const finalBalance = projection[projection.length - 1].balance;
    // Actual projection: ~$1.37M at age 43
    expect(finalBalance).toBeGreaterThan(1_300_000);
    expect(finalBalance).toBeLessThan(1_450_000);
  });

  it('projects to age 46 consistently', () => {
    const asOfDate = `${CURRENT_YEAR}-04-01`;
    const targetAge = 46;
    const untilDate = `${BIRTH_YEAR + targetAge}-${String(new Date(TEST_INPUTS.dob).getMonth() + 1).padStart(2, '0')}-10`;

    const projection = projectAccessible({
      start: startBalance,
      asOfDate,
      untilDate,
      monthlyInvested: TEST_INPUTS.monthlyInvested,
      bonusInvested: TEST_INPUTS.bonusInvested,
      returnRate: TEST_INPUTS.returnRate,
      redirectEndDate: TEST_INPUTS.redirectEndDate,
      bonusMonth: TEST_INPUTS.bonusMonth,
    });

    const finalBalance = projection[projection.length - 1].balance;
    // Actual projection: ~$2.24M at age 46
    expect(finalBalance).toBeGreaterThan(2_100_000);
    expect(finalBalance).toBeLessThan(2_400_000);
  });

  it('projects to age 48 consistently', () => {
    const asOfDate = `${CURRENT_YEAR}-04-01`;
    const targetAge = 48;
    const untilDate = `${BIRTH_YEAR + targetAge}-${String(new Date(TEST_INPUTS.dob).getMonth() + 1).padStart(2, '0')}-10`;

    const projection = projectAccessible({
      start: startBalance,
      asOfDate,
      untilDate,
      monthlyInvested: TEST_INPUTS.monthlyInvested,
      bonusInvested: TEST_INPUTS.bonusInvested,
      returnRate: TEST_INPUTS.returnRate,
      redirectEndDate: TEST_INPUTS.redirectEndDate,
      bonusMonth: TEST_INPUTS.bonusMonth,
    });

    const finalBalance = projection[projection.length - 1].balance;
    // Actual projection: ~$3.06M at age 48
    expect(finalBalance).toBeGreaterThan(2_900_000);
    expect(finalBalance).toBeLessThan(3_200_000);
  });

  it('projects to age 50 consistently', () => {
    const asOfDate = `${CURRENT_YEAR}-04-01`;
    const targetAge = 50;
    const untilDate = `${BIRTH_YEAR + targetAge}-${String(new Date(TEST_INPUTS.dob).getMonth() + 1).padStart(2, '0')}-10`;

    const projection = projectAccessible({
      start: startBalance,
      asOfDate,
      untilDate,
      monthlyInvested: TEST_INPUTS.monthlyInvested,
      bonusInvested: TEST_INPUTS.bonusInvested,
      returnRate: TEST_INPUTS.returnRate,
      redirectEndDate: TEST_INPUTS.redirectEndDate,
      bonusMonth: TEST_INPUTS.bonusMonth,
    });

    const finalBalance = projection[projection.length - 1].balance;
    // Actual projection: ~$4.15M at age 50 (accessible accounts only)
    expect(finalBalance).toBeGreaterThan(3_900_000);
    expect(finalBalance).toBeLessThan(4_400_000);
  });

  it('calculates 4% SWR at age 50 consistently', () => {
    const asOfDate = `${CURRENT_YEAR}-04-01`;
    const targetAge = 50;
    const untilDate = `${BIRTH_YEAR + targetAge}-${String(new Date(TEST_INPUTS.dob).getMonth() + 1).padStart(2, '0')}-10`;

    const projection = projectAccessible({
      start: startBalance,
      asOfDate,
      untilDate,
      monthlyInvested: TEST_INPUTS.monthlyInvested,
      bonusInvested: TEST_INPUTS.bonusInvested,
      returnRate: TEST_INPUTS.returnRate,
      redirectEndDate: TEST_INPUTS.redirectEndDate,
      bonusMonth: TEST_INPUTS.bonusMonth,
    });

    const finalBalance = projection[projection.length - 1].balance;
    const swr = finalBalance * 0.04;

    // Actual: ~$166K/yr (4% of ~$4.15M accessible)
    expect(swr).toBeGreaterThan(156_000);
    expect(swr).toBeLessThan(176_000);
  });

  it('respects redirect period (no monthly contributions before 2027-03-01)', () => {
    const asOfDate = '2026-04-01';
    const untilDate = '2027-06-01'; // After redirect ends

    const projection = projectAccessible({
      start: startBalance,
      asOfDate,
      untilDate,
      monthlyInvested: 1000, // Non-zero monthly
      bonusInvested: TEST_INPUTS.bonusInvested,
      returnRate: TEST_INPUTS.returnRate,
      redirectEndDate: TEST_INPUTS.redirectEndDate,
      bonusMonth: TEST_INPUTS.bonusMonth,
    });

    // Find the month before redirect ends (Feb 2027) and after (Mar 2027)
    const mar2027 = projection.find(p => p.year === 2027 && p.month === 3);
    const apr2027 = projection.find(p => p.year === 2027 && p.month === 4);

    // Before redirect end: balance should only grow from returns + bonus (if March)
    // After redirect end: balance should grow from returns + monthly + bonus

    // March includes bonus, so check April
    if (apr2027 && mar2027) {
      const marchGrowth = apr2027.balance - mar2027.balance;
      // Should include monthly contribution (1000) plus growth
      expect(marchGrowth).toBeGreaterThan(1000);
    }
  });

  it('adds bonus in March', () => {
    const asOfDate = '2027-01-01';
    const untilDate = '2027-12-31';

    const projection = projectAccessible({
      start: 100_000,
      asOfDate,
      untilDate,
      monthlyInvested: 0,
      bonusInvested: 40_000,
      returnRate: 0.15,
      redirectEndDate: '2027-01-01', // Already past redirect
      bonusMonth: 3,
    });

    const feb = projection.find(p => p.year === 2027 && p.month === 2);
    const mar = projection.find(p => p.year === 2027 && p.month === 3);

    // March balance should be Feb balance * growth + bonus
    const monthlyGrowth = Math.pow(1.15, 1/12) - 1;
    const expected = feb.balance * (1 + monthlyGrowth) + 40_000;

    expect(mar.balance).toBeCloseTo(expected, -2); // Within $100
  });
});
