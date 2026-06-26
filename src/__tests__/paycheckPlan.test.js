import { describe, it, expect } from 'vitest';
import {
  accessibleBalance,
  ageAt,
  projectAccessible,
  getCheckpointsFromProjection,
  projectionAtCheckpoints,
  nextCheckpoint,
  overallStatus,
  hasIntermediateWarnings,
  computeAnnualInvestment,
  sumAllocations,
  computeUnallocated,
  isOverAllocated,
  addAllocation,
  removeAllocation,
  updateAllocationAmount,
} from '../utils/paycheckPlan.js';
import { ACCOUNTS } from '../data/accounts.js';
import { CHECKPOINT_AGES } from '../data/spendingFreedomConfig.js';

describe('accessibleBalance', () => {
  it('sums Taxable Brokerage + Crypto + Options from seed data', () => {
    // $380,608.72 + $90,000.00 + $8,000.00
    expect(accessibleBalance(ACCOUNTS)).toBeCloseTo(478_608.72, 2);
  });

  it('returns 0 for empty array or undefined input', () => {
    expect(accessibleBalance([])).toBe(0);
    expect(accessibleBalance(undefined)).toBe(0);
    expect(accessibleBalance(null)).toBe(0);
  });

  it('excludes retirement-restricted accounts', () => {
    const restricted = ACCOUNTS.filter((a) => ['Roth IRA', 'Traditional IRA', '401k', 'HSA'].includes(a.type));
    expect(accessibleBalance(restricted)).toBe(0);
  });

  it('respects a custom type list', () => {
    expect(accessibleBalance(ACCOUNTS, ['Crypto'])).toBe(90_000);
  });
});

describe('ageAt', () => {
  it('computes age 37 for Scott in May 2026', () => {
    expect(ageAt('1989-01-10', '2026-05-16')).toBe(37);
  });

  it('computes age 36 for Scott in December 2025 (before birthday)', () => {
    expect(ageAt('1989-01-10', '2025-12-15')).toBe(36);
  });

  it('handles a birthday-day edge case', () => {
    // Day before 37th birthday still counts as 36.
    expect(ageAt('1989-01-10', '2026-01-09')).toBe(36);
    expect(ageAt('1989-01-10', '2026-01-10')).toBe(37);
  });
});

describe('projectAccessible', () => {
  it('returns a single point when asOfDate === untilDate', () => {
    const points = projectAccessible({
      start: 100_000,
      asOfDate: '2026-05-01',
      untilDate: '2026-05-01',
      salaryMonthly: 1_000,
      bonusAnnual: 10_000,
      returnRate: 0.15,
      redirectEndDate: '2025-01-01',
    });
    expect(points).toHaveLength(1);
    expect(points[0].balance).toBe(100_000);
  });

  it('handles zero return rate without division error', () => {
    const points = projectAccessible({
      start: 100_000,
      asOfDate: '2026-05-01',
      untilDate: '2027-05-01',
      salaryMonthly: 0,
      bonusAnnual: 0,
      returnRate: 0,
      redirectEndDate: '2026-05-01',
    });
    expect(points[points.length - 1].balance).toBe(100_000);
  });

  it('zeroes monthly investments before redirect end date', () => {
    const points = projectAccessible({
      start: 0,
      asOfDate: '2026-05-01',
      untilDate: '2027-05-01',
      monthlyInvested: 1_000,
      bonusInvested: 0,
      returnRate: 0,
      redirectEndDate: '2027-03-01',
    });
    // Iterations: Jun 2026 through May 2027 = 12 months.
    // Monthly investments kick in Mar 2027, Apr 2027, May 2027 → 3 × $1,000 = $3,000.
    expect(points[points.length - 1].balance).toBe(3_000);
  });

  it('adds the bonus investment in March each year', () => {
    const points = projectAccessible({
      start: 0,
      asOfDate: '2026-01-01',
      untilDate: '2028-12-01',
      monthlyInvested: 0,
      bonusInvested: 50_000,
      returnRate: 0,
      redirectEndDate: '2026-01-01',
    });
    // Marches encountered in iterations: 2026, 2027, 2028 = 3 bonuses.
    expect(points[points.length - 1].balance).toBe(150_000);
  });

  it('compounds growth at the specified annual rate', () => {
    const points = projectAccessible({
      start: 100_000,
      asOfDate: '2026-05-01',
      untilDate: '2027-05-01',
      monthlyInvested: 0,
      bonusInvested: 0,
      returnRate: 0.12,
      redirectEndDate: '2026-05-01',
    });
    // 12 monthly steps at (1.12)^(1/12) ⇒ end ≈ 100k × 1.12.
    expect(points[points.length - 1].balance).toBeCloseTo(112_000, 0);
  });

  it('respects a custom bonus month', () => {
    const points = projectAccessible({
      start: 0,
      asOfDate: '2026-01-01',
      untilDate: '2026-12-01',
      monthlyInvested: 0,
      bonusInvested: 10_000,
      returnRate: 0,
      redirectEndDate: '2026-01-01',
      bonusMonth: 7,
    });
    expect(points[points.length - 1].balance).toBe(10_000);
  });

  it('returns one point per month over a multi-year projection', () => {
    const points = projectAccessible({
      start: 100_000,
      asOfDate: '2026-05-01',
      untilDate: '2029-05-01',
      monthlyInvested: 0,
      bonusInvested: 0,
      returnRate: 0.15,
      redirectEndDate: '2026-05-01',
    });
    // 36 monthly iterations + the starting point.
    expect(points).toHaveLength(37);
  });
});

describe('projectionAtCheckpoints', () => {
  const mockProjection = [
    { ym: 2029 * 12 + 0, year: 2029, month: 1, balance: 1_100_000 }, // Jan 2029 ≈ Scott age 40
    { ym: 2032 * 12 + 0, year: 2032, month: 1, balance: 1_620_000 }, // 90% of $1.8M
    { ym: 2035 * 12 + 0, year: 2035, month: 1, balance: 2_500_000 }, // <90% of $3.0M
  ];

  it('classifies green (≥ 100%), yellow (90–100%), red (<90%)', () => {
    const result = projectionAtCheckpoints(mockProjection, '1989-01-10', [
      { age: 40, target: 1_100_000 },
      { age: 43, target: 1_800_000 },
      { age: 46, target: 3_000_000 },
    ]);
    expect(result[0].status).toBe('green');
    expect(result[1].status).toBe('yellow');
    expect(result[2].status).toBe('red');
  });

  it('returns target, projected, and ratio for each checkpoint', () => {
    const result = projectionAtCheckpoints(mockProjection, '1989-01-10', [
      { age: 43, target: 1_800_000 },
    ]);
    expect(result[0].target).toBe(1_800_000);
    expect(result[0].projected).toBe(1_620_000);
    expect(result[0].ratio).toBeCloseTo(0.9, 4);
  });

  it('falls back to the first projection point if checkpoint precedes it', () => {
    const result = projectionAtCheckpoints(
      [{ ym: 2050 * 12, year: 2050, month: 1, balance: 999 }],
      '1989-01-10',
      [{ age: 40, target: 1_100_000 }]
    );
    expect(result[0].projected).toBe(999);
  });
});

describe('nextCheckpoint', () => {
  const dob = '1989-01-10';
  const checkpoints = [
    { age: 40, target: 1_000_000 },
    { age: 43, target: 1_800_000 },
    { age: 46, target: 3_000_000 },
    { age: 48, target: 4_000_000 },
    { age: 50, target: 4_500_000 },
  ];

  it('returns age 40 for Scott in May 2026', () => {
    expect(nextCheckpoint('2026-05-16', dob, checkpoints).age).toBe(40);
  });

  it('returns age 50 when only the final checkpoint remains', () => {
    expect(nextCheckpoint('2037-06-01', dob, checkpoints).age).toBe(50);
  });

  it('returns null after all checkpoints have passed', () => {
    expect(nextCheckpoint('2040-01-15', dob, checkpoints)).toBeNull();
  });
});

describe('overallStatus', () => {
  it('returns red if any checkpoint is red', () => {
    expect(overallStatus([{ status: 'green' }, { status: 'yellow' }, { status: 'red' }])).toBe('red');
  });

  it('returns yellow if any yellow but none red', () => {
    expect(overallStatus([{ status: 'green' }, { status: 'yellow' }])).toBe('yellow');
  });

  it('returns green if all green', () => {
    expect(overallStatus([{ status: 'green' }, { status: 'green' }])).toBe('green');
  });

  it('returns green for empty input', () => {
    expect(overallStatus([])).toBe('green');
    expect(overallStatus(null)).toBe('green');
  });
});

describe('hasIntermediateWarnings', () => {
  it('returns true when final is green but intermediates are red', () => {
    const checkpoints = [
      { age: 40, status: 'red' },
      { age: 43, status: 'red' },
      { age: 50, status: 'green' },
    ];
    expect(hasIntermediateWarnings(checkpoints)).toBe(true);
  });

  it('returns true when final is green but intermediates are yellow', () => {
    const checkpoints = [
      { age: 40, status: 'yellow' },
      { age: 50, status: 'green' },
    ];
    expect(hasIntermediateWarnings(checkpoints)).toBe(true);
  });

  it('returns false when final is green and all intermediates are green', () => {
    const checkpoints = [
      { age: 40, status: 'green' },
      { age: 43, status: 'green' },
      { age: 50, status: 'green' },
    ];
    expect(hasIntermediateWarnings(checkpoints)).toBe(false);
  });

  it('returns false when final is not green', () => {
    const checkpoints = [
      { age: 40, status: 'red' },
      { age: 50, status: 'red' },
    ];
    expect(hasIntermediateWarnings(checkpoints)).toBe(false);
  });

  it('returns false when final is yellow with red intermediates', () => {
    const checkpoints = [
      { age: 40, status: 'red' },
      { age: 50, status: 'yellow' },
    ];
    expect(hasIntermediateWarnings(checkpoints)).toBe(false);
  });

  it('returns false for empty input', () => {
    expect(hasIntermediateWarnings([])).toBe(false);
    expect(hasIntermediateWarnings(null)).toBe(false);
  });

  it('works with custom target age', () => {
    const checkpoints = [
      { age: 40, status: 'red' },
      { age: 45, status: 'green' },
      { age: 50, status: 'yellow' },
    ];
    expect(hasIntermediateWarnings(checkpoints, 45)).toBe(true);
  });
});

describe('computeAnnualInvestment (v2 model)', () => {
  it('totals annual investment from monthly + bonus investments', () => {
    expect(computeAnnualInvestment({ monthlyInvested: 1_000, bonusInvested: 10_000 })).toBe(22_000);
  });

  it('handles missing fields gracefully', () => {
    expect(computeAnnualInvestment({})).toBe(0);
  });
});

describe('integration: Scott today → age 40 with $40k bonus baseline', () => {
  it('shows a sub-target trajectory honestly (status red, not artificially green)', () => {
    const projection = projectAccessible({
      start: 478_608.72,
      asOfDate: '2026-05-16',
      untilDate: '2029-02-01',
      monthlyInvested: 0,
      bonusInvested: 40_000,
      returnRate: 0.176, // Use weighted rate from accessible accounts
      redirectEndDate: '2027-03-01',
    });
    const cps = projectionAtCheckpoints(projection, '1989-01-10', [{ age: 40, target: 1_100_000 }]);
    expect(cps[0].projected).toBeGreaterThan(700_000);
    expect(cps[0].projected).toBeLessThan(1_100_000);
    expect(cps[0].status).toBe('red');
  });
});

describe('Projection-based checkpoints', () => {
  it('checkpoint ages are 40, 43, 46, 48, 50', () => {
    expect(CHECKPOINT_AGES).toEqual([40, 43, 46, 48, 50]);
  });

  it('extracts checkpoint targets from projection at specified ages', () => {
    const dob = '1989-01-10';
    const asOfDate = new Date('2026-05-16');

    // Project to age 50 with $40K bonus, no monthly, 15% return
    const projection = projectAccessible({
      start: 478_608.72,
      asOfDate,
      untilDate: new Date('2039-01-10'), // Age 50
      monthlyInvested: 0,
      bonusInvested: 40_000,
      returnRate: 0.15,
      redirectEndDate: '2027-03-01',
    });

    const checkpoints = getCheckpointsFromProjection(projection, dob, CHECKPOINT_AGES);

    expect(checkpoints).toHaveLength(5);
    expect(checkpoints[0].age).toBe(40);
    expect(checkpoints[4].age).toBe(50);

    // Targets should increase monotonically
    for (let i = 1; i < checkpoints.length; i++) {
      expect(checkpoints[i].target).toBeGreaterThan(checkpoints[i - 1].target);
    }
  });

  it('checkpoint at age 50 matches projected balance at age 50', () => {
    const dob = '1989-01-10';
    const asOfDate = new Date('2026-05-16');

    const projection = projectAccessible({
      start: 478_608.72,
      asOfDate,
      untilDate: new Date('2039-01-10'),
      monthlyInvested: 0,
      bonusInvested: 40_000,
      returnRate: 0.15,
      redirectEndDate: '2027-03-01',
    });

    const checkpoints = getCheckpointsFromProjection(projection, dob, CHECKPOINT_AGES);
    const age50Checkpoint = checkpoints.find((c) => c.age === 50);

    // The checkpoint target should match the projection at age 50
    const age50Projection = projection.find((p) => p.year === 2039 && p.month === 1);
    expect(age50Checkpoint.target).toBeCloseTo(age50Projection.balance, 0);
  });

  it('checkpoints reflect "on track" path - 100% on projection = all green', () => {
    const dob = '1989-01-10';
    const asOfDate = new Date('2026-05-16');

    const projection = projectAccessible({
      start: 478_608.72,
      asOfDate,
      untilDate: new Date('2039-01-10'),
      monthlyInvested: 0,
      bonusInvested: 40_000,
      returnRate: 0.15,
      redirectEndDate: '2027-03-01',
    });

    const checkpoints = getCheckpointsFromProjection(projection, dob, CHECKPOINT_AGES);
    const classified = projectionAtCheckpoints(projection, dob, checkpoints);

    // If projection exactly matches checkpoints, all should be green at 100%
    classified.forEach((c) => {
      expect(c.ratio).toBeCloseTo(1.0, 1);
      expect(c.status).toBe('green');
    });
  });
});

describe('Allocation utilities', () => {
  describe('sumAllocations', () => {
    it('sums allocation amounts correctly', () => {
      const allocations = [
        { id: '1', label: 'FJ40', amount: 800, category: 'fixed' },
        { id: '2', label: 'Bathroom', amount: 1000, category: 'saving' },
      ];
      expect(sumAllocations(allocations)).toBe(1800);
    });

    it('returns 0 for empty array', () => {
      expect(sumAllocations([])).toBe(0);
    });

    it('handles undefined gracefully', () => {
      expect(sumAllocations(undefined)).toBe(0);
    });
  });

  describe('computeUnallocated', () => {
    it('calculates unallocated amount', () => {
      const allocations = [{ id: '1', label: 'Test', amount: 800, category: 'fixed' }];
      expect(computeUnallocated(2000, allocations)).toBe(1200);
    });

    it('returns negative when over-allocated', () => {
      const allocations = [{ id: '1', label: 'Test', amount: 2500, category: 'fixed' }];
      expect(computeUnallocated(2000, allocations)).toBe(-500);
    });
  });

  describe('isOverAllocated', () => {
    it('returns true when allocations exceed available', () => {
      const allocations = [{ id: '1', label: 'Test', amount: 2500, category: 'fixed' }];
      expect(isOverAllocated(2000, allocations)).toBe(true);
    });

    it('returns false when allocations are within budget', () => {
      const allocations = [{ id: '1', label: 'Test', amount: 1500, category: 'fixed' }];
      expect(isOverAllocated(2000, allocations)).toBe(false);
    });

    it('returns false when exactly at budget', () => {
      const allocations = [{ id: '1', label: 'Test', amount: 2000, category: 'fixed' }];
      expect(isOverAllocated(2000, allocations)).toBe(false);
    });
  });

  describe('addAllocation', () => {
    it('adds a new allocation with default category', () => {
      const allocations = [];
      const updated = addAllocation(allocations, 'FJ40', 800);
      expect(updated).toHaveLength(1);
      expect(updated[0].label).toBe('FJ40');
      expect(updated[0].amount).toBe(800);
      expect(updated[0].category).toBe('lifestyle');
      expect(updated[0].locked).toBe(false);
      expect(updated[0].id).toBeDefined();
    });

    it('adds allocation with custom category and locked flag', () => {
      const allocations = [];
      const updated = addAllocation(allocations, 'Investment', 40000, 'invest', true);
      expect(updated[0].category).toBe('invest');
      expect(updated[0].locked).toBe(true);
    });

    it('preserves existing allocations', () => {
      const allocations = [{ id: '1', label: 'Existing', amount: 500, category: 'fixed' }];
      const updated = addAllocation(allocations, 'New', 800);
      expect(updated).toHaveLength(2);
      expect(updated[0].label).toBe('Existing');
      expect(updated[1].label).toBe('New');
    });
  });

  describe('removeAllocation', () => {
    it('removes allocation by ID', () => {
      const allocations = [
        { id: '1', label: 'First', amount: 500, category: 'fixed' },
        { id: '2', label: 'Second', amount: 800, category: 'saving' },
      ];
      const updated = removeAllocation(allocations, '1');
      expect(updated).toHaveLength(1);
      expect(updated[0].id).toBe('2');
    });

    it('returns empty array when removing last item', () => {
      const allocations = [{ id: '1', label: 'Only', amount: 500, category: 'fixed' }];
      const updated = removeAllocation(allocations, '1');
      expect(updated).toHaveLength(0);
    });

    it('returns unchanged array when ID not found', () => {
      const allocations = [{ id: '1', label: 'Test', amount: 500, category: 'fixed' }];
      const updated = removeAllocation(allocations, 'nonexistent');
      expect(updated).toHaveLength(1);
      expect(updated[0].id).toBe('1');
    });
  });

  describe('updateAllocationAmount', () => {
    it('updates amount for matching ID', () => {
      const allocations = [
        { id: '1', label: 'Test', amount: 500, category: 'fixed' },
        { id: '2', label: 'Other', amount: 800, category: 'saving' },
      ];
      const updated = updateAllocationAmount(allocations, '1', 1000);
      expect(updated[0].amount).toBe(1000);
      expect(updated[1].amount).toBe(800);
    });

    it('leaves other properties unchanged', () => {
      const allocations = [{ id: '1', label: 'Test', amount: 500, category: 'fixed', locked: true }];
      const updated = updateAllocationAmount(allocations, '1', 1000);
      expect(updated[0].label).toBe('Test');
      expect(updated[0].category).toBe('fixed');
      expect(updated[0].locked).toBe(true);
    });

    it('returns unchanged array when ID not found', () => {
      const allocations = [{ id: '1', label: 'Test', amount: 500, category: 'fixed' }];
      const updated = updateAllocationAmount(allocations, 'nonexistent', 1000);
      expect(updated[0].amount).toBe(500);
    });
  });
});
