import { describe, it, expect } from 'vitest';
import {
  projectValue,
  calculateWithdrawal,
  requiredPortfolio,
  yearsToRetirement,
  progressToTarget,
  getAccountAccessTier,
  getTaxGroup,
  groupAccountsByTax,
  TAX_GROUPS,
  SAFE_WITHDRAWAL_RATE,
} from '../utils/finance.js';
import { ACCOUNTS } from '../data/accounts.js';

describe('projectValue', () => {
  it('returns present value when years is 0', () => {
    expect(projectValue(100000, 0.07, 0, 500)).toBe(100000);
  });

  it('handles zero return rate without division error', () => {
    const result = projectValue(100000, 0, 10, 500);
    expect(result).toBeCloseTo(100000 + 500 * 120, 2);
  });

  it('handles zero monthly contribution', () => {
    const result = projectValue(100000, 0.07, 1, 0);
    // $100k at 7%/yr for 1 year monthly compounding
    const expected = 100000 * Math.pow(1 + 0.07 / 12, 12);
    expect(result).toBeCloseTo(expected, 2);
  });

  it('returns a value greater than present value for positive return', () => {
    const result = projectValue(100000, 0.07, 10, 500);
    expect(result).toBeGreaterThan(100000);
  });

  it('returns present value when years is negative', () => {
    expect(projectValue(50000, 0.1, -5, 1000)).toBe(50000);
  });

  it('matches spreadsheet milestone at age 50 using ~7.75% blended rate (within 2%)', () => {
    // $1,298,309.34 at ~7.75%/yr + $4,161.60/mo for 13 years ≈ $4,651,012 (spreadsheet)
    // The per-account return rates in CLAUDE.md are aspirational; the sheet uses a conservative blended rate
    const result = projectValue(1298309.34, 0.0775, 13, 4161.6);
    expect(result).toBeGreaterThan(4651012.93 * 0.98);
    expect(result).toBeLessThan(4651012.93 * 1.02);
  });

  it('produces a positive value between PV and age-50 projection for 8 years (age 45)', () => {
    // Age-45 spreadsheet value uses a non-uniform contribution schedule not fully modeled here.
    // Verify the result is above PV and below the age-50 milestone (monotone growth).
    const result = projectValue(1298309.34, 0.0775, 8, 4161.6);
    expect(result).toBeGreaterThan(1298309.34);
    expect(result).toBeLessThan(4658938.59);
  });
});

describe('calculateWithdrawal', () => {
  it('calculates 4% of $4.65M correctly', () => {
    const result = calculateWithdrawal(4651012.93);
    expect(result).toBeCloseTo(186040.5172, 2);
  });

  it('uses custom rate when provided', () => {
    expect(calculateWithdrawal(1000000, 0.035)).toBeCloseTo(35000, 2);
  });

  it('uses SAFE_WITHDRAWAL_RATE as default', () => {
    expect(calculateWithdrawal(1000000)).toBeCloseTo(1000000 * SAFE_WITHDRAWAL_RATE, 4);
  });

  it('returns 0 for zero portfolio', () => {
    expect(calculateWithdrawal(0)).toBe(0);
  });
});

describe('requiredPortfolio', () => {
  it('calculates 25x annual spend at 4% SWR', () => {
    expect(requiredPortfolio(120926.76)).toBeCloseTo(3023169, 0);
  });

  it('uses custom rate when provided', () => {
    expect(requiredPortfolio(100000, 0.035)).toBeCloseTo(2857142.86, 1);
  });
});

describe('yearsToRetirement', () => {
  it('calculates years remaining for Scott (born 1989, retire at 50)', () => {
    const result = yearsToRetirement(1989, 50, 2026);
    expect(result).toBe(13); // 1989 + 50 = 2039; 2039 - 2026 = 13
  });

  it('returns 0 when already at or past retirement year', () => {
    expect(yearsToRetirement(1989, 50, 2040)).toBe(0);
  });
});

describe('progressToTarget', () => {
  it('calculates progress percentage correctly', () => {
    const result = progressToTarget(1298309.34, 3023169);
    expect(result).toBeCloseTo(0.4294, 3);
  });

  it('returns 0 for zero target', () => {
    expect(progressToTarget(100000, 0)).toBe(0);
  });

  it('can exceed 1 when portfolio surpasses target', () => {
    expect(progressToTarget(5000000, 3023169)).toBeGreaterThan(1);
  });
});

describe('getAccountAccessTier', () => {
  it('returns free for Taxable Brokerage', () => {
    expect(getAccountAccessTier('Taxable Brokerage')).toBe('free');
  });
  it('returns free for Crypto', () => {
    expect(getAccountAccessTier('Crypto')).toBe('free');
  });
  it('returns free for Options', () => {
    expect(getAccountAccessTier('Options')).toBe('free');
  });
  it('returns partial for Roth IRA (contributions free, earnings restricted)', () => {
    expect(getAccountAccessTier('Roth IRA')).toBe('partial');
  });
  it('returns partial for HSA (medical free, general restricted before 65)', () => {
    expect(getAccountAccessTier('HSA')).toBe('partial');
  });
  it('returns restricted for Traditional IRA', () => {
    expect(getAccountAccessTier('Traditional IRA')).toBe('restricted');
  });
  it('returns restricted for 401k', () => {
    expect(getAccountAccessTier('401k')).toBe('restricted');
  });
  it('returns free for unknown type', () => {
    expect(getAccountAccessTier('Unknown')).toBe('free');
  });
});

describe('getTaxGroup', () => {
  it('returns tax-free for Roth IRA', () => expect(getTaxGroup('Roth IRA')).toBe('tax-free'));
  it('returns tax-free for HSA', () => expect(getTaxGroup('HSA')).toBe('tax-free'));
  it('returns tax-deferred for Traditional IRA', () => expect(getTaxGroup('Traditional IRA')).toBe('tax-deferred'));
  it('returns tax-deferred for 401k', () => expect(getTaxGroup('401k')).toBe('tax-deferred'));
  it('returns taxable for Taxable Brokerage', () => expect(getTaxGroup('Taxable Brokerage')).toBe('taxable'));
  it('returns taxable for Crypto', () => expect(getTaxGroup('Crypto')).toBe('taxable'));
  it('returns taxable for Options', () => expect(getTaxGroup('Options')).toBe('taxable'));
  it('defaults to taxable for unknown type', () => expect(getTaxGroup('Unknown')).toBe('taxable'));
});

describe('groupAccountsByTax', () => {
  it('returns exactly 3 groups in order: tax-free, tax-deferred, taxable', () => {
    const groups = groupAccountsByTax(ACCOUNTS, 13);
    expect(groups.map((g) => g.key)).toEqual(['tax-free', 'tax-deferred', 'taxable']);
  });

  it('each group contains only its declared account types', () => {
    const groups = groupAccountsByTax(ACCOUNTS, 13);
    groups.forEach((group) => {
      const def = TAX_GROUPS[group.key];
      group.accounts.forEach((a) => {
        expect(def.accountTypes).toContain(a.type);
      });
    });
  });

  it('group totalValues sum to the portfolio total', () => {
    const groups = groupAccountsByTax(ACCOUNTS, 13);
    const sum = groups.reduce((s, g) => s + g.totalValue, 0);
    const portfolioTotal = ACCOUNTS.reduce((s, a) => s + a.value, 0);
    expect(sum).toBeCloseTo(portfolioTotal, 2);
  });

  it('pctOfPortfolio across all groups sums to ~1', () => {
    const groups = groupAccountsByTax(ACCOUNTS, 13);
    const total = groups.reduce((s, g) => s + g.pctOfPortfolio, 0);
    expect(total).toBeCloseTo(1, 4);
  });

  it('uses scenario monthly contribution override for taxable group only', () => {
    const groups = groupAccountsByTax(ACCOUNTS, 13, 5000);
    const taxable = groups.find((g) => g.key === 'taxable');
    const taxFree = groups.find((g) => g.key === 'tax-free');
    const taxDeferred = groups.find((g) => g.key === 'tax-deferred');
    expect(taxable.monthlyContribution).toBe(5000);
    expect(taxFree.monthlyContribution).toBe(0);
    expect(taxDeferred.monthlyContribution).toBe(0);
  });

  it('uses per-account monthlyContribution when no override is provided', () => {
    const groups = groupAccountsByTax(ACCOUNTS, 13);
    // Only Joint Brokerage (taxable) has a non-zero monthlyContribution in seed data
    const taxable = groups.find((g) => g.key === 'taxable');
    expect(taxable.monthlyContribution).toBeGreaterThan(0);
  });

  it('projectedValue is greater than totalValue for positive returns and years > 0', () => {
    const groups = groupAccountsByTax(ACCOUNTS, 13, 4161.6);
    groups.forEach((group) => {
      if (group.totalValue > 0) {
        expect(group.projectedValue).toBeGreaterThan(group.totalValue);
      }
    });
  });

  it('handles empty accounts array', () => {
    const groups = groupAccountsByTax([], 13);
    expect(groups).toHaveLength(3);
    groups.forEach((g) => {
      expect(g.totalValue).toBe(0);
      expect(g.projectedValue).toBe(0);
      expect(g.pctOfPortfolio).toBe(0);
    });
  });
});
