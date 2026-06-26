import { describe, it, expect } from 'vitest';
import {
  TAX_BRACKETS_ORDINARY_MFJ,
  STANDARD_DEDUCTION_MFJ,
  CONVERSION_HEADROOM_22PCT,
  CONVERSION_HEADROOM_12PCT,
  inflatedThreshold,
  marginalRate,
  totalTax,
  conversionHeadroom,
  stackingAnalysis,
} from '../data/taxConstants.js';
import {
  CONVERSION_STRATEGIES,
  CONVERSION_PHASES,
  getCurrentPhase,
  currentMarginalRates,
  bridgePeriodRates,
  availableHeadroom,
  generateConversionPlan,
  lifetimeTaxSavings,
  getRecommendationSummary,
} from '../utils/rothConversion.js';

describe('Tax Constants', () => {
  describe('inflatedThreshold', () => {
    it('returns unchanged threshold for 0 years', () => {
      expect(inflatedThreshold(100_000, 0)).toBe(100_000);
    });

    it('inflates correctly at 2.5% for 1 year', () => {
      expect(inflatedThreshold(100_000, 1, 0.025)).toBeCloseTo(102_500, 0);
    });

    it('inflates correctly at 2.5% for 10 years', () => {
      const inflated = inflatedThreshold(100_000, 10, 0.025);
      expect(inflated).toBeCloseTo(128_008, 0);
    });

    it('inflates 22% headroom correctly', () => {
      const base = 179_200;
      const inflated = inflatedThreshold(base, 13, 0.025); // 13 years to retirement
      expect(inflated).toBeGreaterThan(base);
    });
  });

  describe('marginalRate', () => {
    it('returns 10% for income in first bracket', () => {
      expect(marginalRate(10_000)).toBe(0.10);
    });

    it('returns 12% for income in second bracket', () => {
      expect(marginalRate(50_000)).toBe(0.12);
    });

    it('returns 22% for income in third bracket', () => {
      expect(marginalRate(150_000)).toBe(0.22);
    });

    it('returns 24% for income in fourth bracket', () => {
      expect(marginalRate(300_000)).toBe(0.24);
    });

    it('returns 37% for income in top bracket', () => {
      expect(marginalRate(1_000_000)).toBe(0.37);
    });
  });

  describe('totalTax', () => {
    it('calculates tax correctly for $50,000 taxable income', () => {
      // First $24,800 at 10% = $2,480
      // Next $25,200 at 12% = $3,024
      // Total = $5,504
      const tax = totalTax(50_000);
      expect(tax).toBeCloseTo(5_504, 0);
    });

    it('calculates tax correctly for $150,000 taxable income', () => {
      // $24,800 * 0.10 = $2,480
      // $76,000 * 0.12 = $9,120
      // $49,200 * 0.22 = $10,824
      // Total = $22,424
      const tax = totalTax(150_000);
      expect(tax).toBeCloseTo(22_424, 0);
    });
  });

  describe('conversionHeadroom', () => {
    it('calculates headroom to 22% bracket correctly', () => {
      const current = 50_000; // Currently in 12% bracket
      const headroom = conversionHeadroom(current, 0.22);
      expect(headroom).toBe(211_400 - 50_000);
    });

    it('returns 0 when already at or above target bracket', () => {
      const current = 250_000; // Already in 24% bracket
      const headroom = conversionHeadroom(current, 0.22);
      expect(headroom).toBe(0);
    });
  });

  describe('stackingAnalysis', () => {
    it('identifies LTCG stays at 15% with aggressive conversion', () => {
      const ordinaryIncome = 179_200; // Aggressive conversion
      const ltcgIncome = 220_000; // Bridge period withdrawals
      const analysis = stackingAnalysis(ordinaryIncome, ltcgIncome);

      expect(analysis.ordinaryRate).toBe(0.22);
      expect(analysis.ltcgRate).toBe(0.15);
      expect(analysis.totalIncome).toBe(399_200);
      expect(analysis.ltcgPushedTo20Pct).toBe(false);
    });

    it('identifies when LTCG is pushed to 20% bracket', () => {
      const ordinaryIncome = 500_000;
      const ltcgIncome = 200_000;
      const analysis = stackingAnalysis(ordinaryIncome, ltcgIncome);

      expect(analysis.ltcgRate).toBe(0.20);
      expect(analysis.ltcgPushedTo20Pct).toBe(true);
    });
  });
});

describe('Roth Conversion Engine', () => {
  describe('getCurrentPhase', () => {
    it('returns WORKING for age 37, retirement 50', () => {
      expect(getCurrentPhase(37, 50)).toBe(CONVERSION_PHASES.WORKING);
    });

    it('returns BRIDGE for age 50, retirement 50', () => {
      expect(getCurrentPhase(50, 50)).toBe(CONVERSION_PHASES.BRIDGE);
    });

    it('returns BRIDGE for age 55, retirement 50', () => {
      expect(getCurrentPhase(55, 50)).toBe(CONVERSION_PHASES.BRIDGE);
    });

    it('returns PRE_RMD for age 60', () => {
      expect(getCurrentPhase(60, 50)).toBe(CONVERSION_PHASES.PRE_RMD);
    });

    it('returns RMD for age 73', () => {
      expect(getCurrentPhase(73, 50)).toBe(CONVERSION_PHASES.RMD);
    });
  });

  describe('currentMarginalRates', () => {
    it('calculates working year rates correctly', () => {
      const grossIncome = 340_000; // $225K salary + $115K bonus
      const rates = currentMarginalRates(grossIncome);

      expect(rates.taxableIncome).toBe(340_000 - STANDARD_DEDUCTION_MFJ);
      expect(rates.federal).toBe(0.24);
      expect(rates.state).toBe(0.066);
      expect(rates.allIn).toBeCloseTo(0.306, 3);
    });
  });

  describe('bridgePeriodRates', () => {
    it('calculates bridge period rates with 0 ordinary income', () => {
      const rates = bridgePeriodRates(220_000);

      expect(rates.federal).toBe(0.10); // $0 ordinary income → 10% bracket
      expect(rates.ltcgRate).toBe(0.15); // $220K LTCG → 15% bracket
    });
  });

  describe('availableHeadroom', () => {
    it('returns 0 for working years', () => {
      const headroom = availableHeadroom({
        age: 37,
        retirementAge: 50,
        retirementExpenses: 220_000,
        ssIncome: 0,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
        yearsFromNow: 0,
      });

      expect(headroom).toBe(0);
    });

    it('returns $179,200 aggressive headroom at age 50 (2026 base)', () => {
      const headroom = availableHeadroom({
        age: 50,
        retirementAge: 50,
        retirementExpenses: 220_000,
        ssIncome: 0,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
        yearsFromNow: 0,
      });

      expect(headroom).toBe(CONVERSION_HEADROOM_22PCT);
    });

    it('returns $68,600 conservative headroom at age 50 (2026 base)', () => {
      const headroom = availableHeadroom({
        age: 50,
        retirementAge: 50,
        retirementExpenses: 220_000,
        ssIncome: 0,
        strategy: CONVERSION_STRATEGIES.CONSERVATIVE,
        yearsFromNow: 0,
      });

      expect(headroom).toBe(CONVERSION_HEADROOM_12PCT);
    });

    it('inflates headroom correctly for future years', () => {
      const headroom2039 = availableHeadroom({
        age: 50,
        retirementAge: 50,
        retirementExpenses: 220_000,
        ssIncome: 0,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
        yearsFromNow: 13, // 2039 - 2026
      });

      const inflatedBase = inflatedThreshold(CONVERSION_HEADROOM_22PCT, 13, 0.025);
      expect(headroom2039).toBeCloseTo(inflatedBase, 0);
    });

    it('reduces headroom by SS income at age 70', () => {
      const headroom = availableHeadroom({
        age: 70,
        retirementAge: 50,
        retirementExpenses: 220_000,
        ssIncome: 80_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
        yearsFromNow: 44, // 2070 - 2026
      });

      const inflatedBase = inflatedThreshold(CONVERSION_HEADROOM_22PCT, 44, 0.025);
      expect(headroom).toBeLessThan(inflatedBase);
      expect(headroom).toBeGreaterThan(0);
    });

    it('verifies LTCG stacking constraint during bridge period', () => {
      // High LTCG should limit conversion to prevent pushing LTCG to 20%
      const headroom = availableHeadroom({
        age: 50,
        retirementAge: 50,
        retirementExpenses: 500_000, // Very high LTCG withdrawals
        ssIncome: 0,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
        yearsFromNow: 0,
      });

      // Should be limited by LTCG stacking, not just 22% bracket ceiling
      expect(headroom).toBeLessThan(CONVERSION_HEADROOM_22PCT);
    });
  });

  describe('generateConversionPlan', () => {
    it('recommends $0 conversion for all working years (ages 37-49)', () => {
      const plan = generateConversionPlan({
        currentAge: 37,
        dob: '1989-01-10',
        retirementAge: 50,
        traditionalBalance: 791_000,
        returnRate: 0.15,
        retirementExpenses: 220_000,
        ssIncomeAt70: 80_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
      });

      const workingYears = plan.filter((y) => y.age < 50);
      workingYears.forEach((year) => {
        expect(year.recommended).toBe(0);
        expect(year.phase).toBe(CONVERSION_PHASES.WORKING);
      });
    });

    it('recommends aggressive conversions during bridge period (ages 50-59)', () => {
      const plan = generateConversionPlan({
        currentAge: 37,
        dob: '1989-01-10',
        retirementAge: 50,
        traditionalBalance: 791_000,
        returnRate: 0.15,
        retirementExpenses: 220_000,
        ssIncomeAt70: 80_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
      });

      const bridgeYears = plan.filter((y) => y.age >= 50 && y.age < 60);
      bridgeYears.forEach((year) => {
        expect(year.recommended).toBeGreaterThan(0);
        expect(year.phase).toBe(CONVERSION_PHASES.BRIDGE);
        expect(year.marginalRate).toBe(0.22);
      });
    });

    it('traditional balance reduces by conversion amount each year', () => {
      const plan = generateConversionPlan({
        currentAge: 50,
        dob: '1989-01-10',
        retirementAge: 50,
        traditionalBalance: 1_000_000,
        returnRate: 0.10,
        retirementExpenses: 220_000,
        ssIncomeAt70: 80_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
      });

      // Verify balance decreases each year
      for (let i = 1; i < plan.length; i++) {
        if (plan[i - 1].recommended > 0) {
          expect(plan[i].traditionalBalance).toBeLessThan(plan[i - 1].traditionalBalance);
        }
      }
    });

    it('SS income at 70 reduces conversion headroom', () => {
      const plan = generateConversionPlan({
        currentAge: 37,
        dob: '1989-01-10',
        retirementAge: 50,
        traditionalBalance: 5_000_000, // Large balance to test headroom
        returnRate: 0.10,
        retirementExpenses: 220_000,
        ssIncomeAt70: 80_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
      });

      const age69 = plan.find((y) => y.age === 69);
      const age70 = plan.find((y) => y.age === 70);

      // Age 70+ should have lower recommended conversion due to SS income
      expect(age70.recommended).toBeLessThan(age69.recommended);
    });

    it('completes plan from current age to RMD age (73)', () => {
      const plan = generateConversionPlan({
        currentAge: 37,
        dob: '1989-01-10',
        retirementAge: 50,
        traditionalBalance: 791_000,
        returnRate: 0.15,
        retirementExpenses: 220_000,
        ssIncomeAt70: 80_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
      });

      expect(plan.length).toBe(73 - 37 + 1);
      expect(plan[0].age).toBe(37);
      expect(plan[plan.length - 1].age).toBe(73);
    });
  });

  describe('lifetimeTaxSavings', () => {
    it('calculates lifetime tax savings correctly', () => {
      const plan = generateConversionPlan({
        currentAge: 37,
        dob: '1989-01-10',
        retirementAge: 50,
        traditionalBalance: 791_000,
        returnRate: 0.15,
        retirementExpenses: 220_000,
        ssIncomeAt70: 80_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
      });

      const savings = lifetimeTaxSavings({
        conversionPlan: plan,
        traditionalBalance: 791_000,
        returnRate: 0.15,
        rmdRate: 0.32,
      });

      expect(savings.withoutConversion.balanceAtRMD).toBeGreaterThan(791_000);
      expect(savings.withConversion.totalTax).toBeGreaterThan(0);
      expect(savings.savings).toBeGreaterThan(0);
    });

    it('verifies tax savings at 1, 5, and 9-year bridge horizons', () => {
      // 1-year bridge
      const plan1yr = generateConversionPlan({
        currentAge: 59,
        dob: '1989-01-10',
        retirementAge: 50,
        traditionalBalance: 2_000_000,
        returnRate: 0.10,
        retirementExpenses: 220_000,
        ssIncomeAt70: 80_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
      });

      const savings1yr = lifetimeTaxSavings({
        conversionPlan: plan1yr,
        traditionalBalance: 2_000_000,
        returnRate: 0.10,
        rmdRate: 0.32,
      });

      // 5-year bridge
      const plan5yr = generateConversionPlan({
        currentAge: 55,
        dob: '1989-01-10',
        retirementAge: 50,
        traditionalBalance: 2_000_000,
        returnRate: 0.10,
        retirementExpenses: 220_000,
        ssIncomeAt70: 80_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
      });

      const savings5yr = lifetimeTaxSavings({
        conversionPlan: plan5yr,
        traditionalBalance: 2_000_000,
        returnRate: 0.10,
        rmdRate: 0.32,
      });

      // 9-year bridge
      const plan9yr = generateConversionPlan({
        currentAge: 51,
        dob: '1989-01-10',
        retirementAge: 50,
        traditionalBalance: 2_000_000,
        returnRate: 0.10,
        retirementExpenses: 220_000,
        ssIncomeAt70: 80_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
      });

      const savings9yr = lifetimeTaxSavings({
        conversionPlan: plan9yr,
        traditionalBalance: 2_000_000,
        returnRate: 0.10,
        rmdRate: 0.32,
      });

      // More bridge years = more conversion opportunities = greater savings
      expect(savings9yr.savings).toBeGreaterThan(savings5yr.savings);
      expect(savings5yr.savings).toBeGreaterThan(savings1yr.savings);
    });

    it('handles case where traditional balance is fully converted before 73', () => {
      const plan = generateConversionPlan({
        currentAge: 50,
        dob: '1989-01-10',
        retirementAge: 50,
        traditionalBalance: 500_000, // Small enough to fully convert
        returnRate: 0.05,
        retirementExpenses: 220_000,
        ssIncomeAt70: 80_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
      });

      const lastYear = plan[plan.length - 1];
      expect(lastYear.traditionalBalance).toBeLessThan(10_000); // Nearly $0

      const savings = lifetimeTaxSavings({
        conversionPlan: plan,
        traditionalBalance: 500_000,
        returnRate: 0.05,
        rmdRate: 0.32,
      });

      expect(savings.withConversion.remainingBalance).toBeLessThan(10_000);
      expect(savings.withConversion.taxOnRemaining).toBeLessThan(3_200);
    });
  });

  describe('getRecommendationSummary', () => {
    it('returns correct summary for working phase', () => {
      const summary = getRecommendationSummary({
        currentAge: 37,
        retirementAge: 50,
        grossIncome: 340_000,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
        bridgeYears: 10,
        annualConversion: 179_200,
        lifetimeSavings: 500_000,
      });

      expect(summary.phase).toBe('working');
      expect(summary.message).toContain("Don't convert yet");
      expect(summary.message).toContain('30.6%');
      expect(summary.callToAction).toContain('age 50');
      expect(summary.stats.currentMarginalRate).toBeCloseTo(0.306, 3);
    });

    it('returns correct summary for bridge phase', () => {
      const summary = getRecommendationSummary({
        currentAge: 52,
        retirementAge: 50,
        grossIncome: 0,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
        bridgeYears: 10,
        annualConversion: 185_000,
        lifetimeSavings: 500_000,
      });

      expect(summary.phase).toBe('bridge');
      expect(summary.message).toContain('Convert now');
      expect(summary.callToAction).toContain('this year');
    });

    it('returns correct summary for pre-RMD phase', () => {
      const summary = getRecommendationSummary({
        currentAge: 65,
        retirementAge: 50,
        grossIncome: 0,
        strategy: CONVERSION_STRATEGIES.AGGRESSIVE,
        bridgeYears: 10,
        annualConversion: 150_000,
        lifetimeSavings: 300_000,
      });

      expect(summary.phase).toBe('pre-rmd');
      expect(summary.message).toContain('before RMDs');
      expect(summary.stats.yearsUntilRMD).toBe(8);
    });
  });
});
