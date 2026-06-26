/**
 * Roth Conversion Recommendation Engine
 *
 * Analyzes tax situation across three life phases and generates year-by-year
 * conversion recommendations to minimize lifetime tax burden.
 *
 * Three phases:
 * 1. Working years (now - age 50): High marginal rate, $0 conversions
 * 2. Bridge period (age 50-59): Low marginal rate, aggressive conversions
 * 3. Pre-RMD (age 60-72): Moderate rate, convert remainder before RMDs at 73
 */

import {
  TAX_BRACKETS_ORDINARY_MFJ,
  STANDARD_DEDUCTION_MFJ,
  CONVERSION_HEADROOM_22PCT,
  CONVERSION_HEADROOM_12PCT,
  RMD_AGE,
  DELAWARE_MARGINAL_RATE,
  inflatedThreshold,
  marginalRate,
  totalTax,
  stackingAnalysis,
} from '../data/taxConstants.js';

/**
 * Conversion strategy options.
 */
export const CONVERSION_STRATEGIES = {
  AGGRESSIVE: 'aggressive', // Fill 22% bracket
  CONSERVATIVE: 'conservative', // Fill 12% bracket
};

/**
 * Life phases for conversion planning.
 */
export const CONVERSION_PHASES = {
  WORKING: 'working',
  BRIDGE: 'bridge',
  PRE_RMD: 'pre-rmd',
  RMD: 'rmd',
};

/**
 * Determine current life phase based on age.
 *
 * @param {number} age - Current age
 * @param {number} retirementAge - Target retirement age
 * @returns {string} - Phase key from CONVERSION_PHASES
 */
export function getCurrentPhase(age, retirementAge) {
  if (age < retirementAge) return CONVERSION_PHASES.WORKING;
  if (age < 60) return CONVERSION_PHASES.BRIDGE;
  if (age < RMD_AGE) return CONVERSION_PHASES.PRE_RMD;
  return CONVERSION_PHASES.RMD;
}

/**
 * Calculate current marginal rate including state tax.
 *
 * @param {number} grossIncome - Gross income (salary + bonus)
 * @returns {{ federal: number, state: number, allIn: number, taxableIncome: number }}
 */
export function currentMarginalRates(grossIncome) {
  const taxableIncome = grossIncome - STANDARD_DEDUCTION_MFJ;
  const federal = marginalRate(taxableIncome);
  const state = DELAWARE_MARGINAL_RATE;
  const allIn = federal + state;

  return {
    federal,
    state,
    allIn,
    taxableIncome,
  };
}

/**
 * Calculate bridge period marginal rate (retirement, $0 earned income).
 * Assumes ordinary income = $0, LTCG withdrawals for living expenses.
 *
 * @param {number} ltcgWithdrawals - Annual LTCG withdrawals during bridge
 * @returns {{ federal: number, ltcgRate: number }}
 */
export function bridgePeriodRates(ltcgWithdrawals) {
  // Ordinary income = $0 (no salary, no conversions yet)
  // Available bracket space starts at $0 taxable income
  const ordinaryIncome = 0;

  const analysis = stackingAnalysis(ordinaryIncome, ltcgWithdrawals);

  return {
    federal: analysis.ordinaryRate, // Marginal rate for conversions
    ltcgRate: analysis.ltcgRate, // Rate on LTCG withdrawals
  };
}

/**
 * Calculate available conversion headroom for a given year.
 *
 * @param {object} params
 * @param {number} params.age - Age in this year
 * @param {number} params.retirementAge - Retirement age
 * @param {number} params.retirementExpenses - Annual bridge period expenses
 * @param {number} params.ssIncome - SS income (if claimed)
 * @param {string} params.strategy - 'aggressive' or 'conservative'
 * @param {number} params.yearsFromNow - Years from base year (for inflation)
 * @param {number} [params.inflationRate=0.025] - Bracket inflation rate
 * @returns {number} - Available headroom in dollars
 */
export function availableHeadroom({
  age,
  retirementAge,
  retirementExpenses,
  ssIncome,
  strategy,
  yearsFromNow,
  inflationRate = 0.025,
}) {
  const phase = getCurrentPhase(age, retirementAge);

  // Phase 1: Working years — no conversions
  if (phase === CONVERSION_PHASES.WORKING) return 0;

  // Base headroom for strategy
  const baseHeadroom =
    strategy === CONVERSION_STRATEGIES.AGGRESSIVE
      ? CONVERSION_HEADROOM_22PCT
      : CONVERSION_HEADROOM_12PCT;

  // Inflate to future year
  const inflatedHeadroom = inflatedThreshold(baseHeadroom, yearsFromNow, inflationRate);

  // Phase 2: Bridge period — full headroom available (no earned income, no SS yet)
  if (phase === CONVERSION_PHASES.BRIDGE) {
    // Verify LTCG stacking: ordinary income (conversion) + LTCG must stay under 20% threshold
    const ltcgIncome = retirementExpenses; // Simplified: assume all expenses = LTCG
    const ltcg20PctThreshold = inflatedThreshold(613_700, yearsFromNow, inflationRate);

    const maxBeforeLtcgPush = ltcg20PctThreshold - ltcgIncome;
    return Math.min(inflatedHeadroom, Math.max(0, maxBeforeLtcgPush));
  }

  // Phase 3: Pre-RMD — reduce headroom by SS income
  if (phase === CONVERSION_PHASES.PRE_RMD) {
    return Math.max(0, inflatedHeadroom - ssIncome);
  }

  // Phase 4: RMDs started — no conversions recommended
  return 0;
}

/**
 * Generate year-by-year conversion recommendations.
 *
 * @param {object} params
 * @param {number} params.currentAge - Current age
 * @param {string} params.dob - Date of birth (YYYY-MM-DD)
 * @param {number} params.retirementAge - Target retirement age
 * @param {number} params.traditionalBalance - Current traditional IRA/401k balance
 * @param {number} params.returnRate - Annual return rate (decimal)
 * @param {number} params.retirementExpenses - Annual bridge period expenses
 * @param {number} params.ssIncomeAt70 - Combined SS income at age 70
 * @param {string} [params.strategy='aggressive'] - Conversion strategy
 * @param {number} [params.inflationRate=0.025] - Bracket inflation rate
 * @param {number} [params.baseYear=2026] - Base year for calculations
 * @returns {Array<{age, year, phase, recommended, marginalRate, traditionalBalance, taxOnConversion, cumulativeTax}>}
 */
export function generateConversionPlan({
  currentAge,
  dob,
  retirementAge,
  traditionalBalance,
  returnRate,
  retirementExpenses,
  ssIncomeAt70,
  strategy = CONVERSION_STRATEGIES.AGGRESSIVE,
  inflationRate = 0.025,
  baseYear = 2026,
}) {
  const birthYear = new Date(dob).getFullYear();
  const plan = [];
  let balance = traditionalBalance;
  let cumulativeTax = 0;

  // Generate plan from current age to age 73
  for (let age = currentAge; age <= RMD_AGE; age++) {
    const year = birthYear + age;
    const yearsFromNow = year - baseYear;
    const phase = getCurrentPhase(age, retirementAge);

    // SS income starts at 70
    const ssIncome = age >= 70 ? ssIncomeAt70 : 0;

    // Calculate available headroom
    const headroom = availableHeadroom({
      age,
      retirementAge,
      retirementExpenses,
      ssIncome,
      strategy,
      yearsFromNow,
      inflationRate,
    });

    // Recommended conversion = min(headroom, remaining balance)
    const recommended = Math.min(headroom, balance);

    // Marginal rate for this year
    let marginalRateValue;
    if (phase === CONVERSION_PHASES.WORKING) {
      marginalRateValue = 0.24; // Approximate working marginal rate
    } else if (phase === CONVERSION_PHASES.BRIDGE) {
      marginalRateValue = 0.22; // 22% bracket target
    } else {
      marginalRateValue = 0.24; // Post-60 rate
    }

    // Tax on this year's conversion
    const taxOnConversion = recommended * marginalRateValue;
    cumulativeTax += taxOnConversion;

    plan.push({
      age,
      year,
      phase,
      recommended,
      marginalRate: marginalRateValue,
      traditionalBalance: balance,
      taxOnConversion,
      cumulativeTax,
    });

    // Update balance for next year
    balance = balance - recommended;
    if (balance > 0) {
      balance *= 1 + returnRate; // Growth on remaining balance
    }
  }

  return plan;
}

/**
 * Calculate lifetime tax savings: no conversion vs recommended conversion plan.
 *
 * @param {object} params
 * @param {Array} params.conversionPlan - Output from generateConversionPlan
 * @param {number} params.traditionalBalance - Current traditional balance
 * @param {number} params.returnRate - Annual return rate
 * @param {number} params.rmdRate - Assumed marginal rate during RMDs (e.g., 0.32)
 * @returns {{ withoutConversion, withConversion, savings }}
 */
export function lifetimeTaxSavings({
  conversionPlan,
  traditionalBalance,
  returnRate,
  rmdRate = 0.32,
}) {
  // WITHOUT conversion: balance grows until RMD age, then taxed at rmdRate
  const yearsToRMD = conversionPlan.length;
  const balanceAtRMD = traditionalBalance * Math.pow(1 + returnRate, yearsToRMD);
  const taxWithoutConversion = balanceAtRMD * rmdRate;

  // WITH conversion: cumulative tax from conversion plan
  const lastYear = conversionPlan[conversionPlan.length - 1];
  const taxWithConversion = lastYear.cumulativeTax;

  // Remaining balance at RMD age (if any)
  const remainingBalance = lastYear.traditionalBalance;
  const taxOnRemaining = remainingBalance * rmdRate;
  const totalTaxWithConversion = taxWithConversion + taxOnRemaining;

  return {
    withoutConversion: {
      balanceAtRMD,
      estimatedTax: taxWithoutConversion,
    },
    withConversion: {
      cumulativeTax: taxWithConversion,
      remainingBalance,
      taxOnRemaining,
      totalTax: totalTaxWithConversion,
    },
    savings: taxWithoutConversion - totalTaxWithConversion,
  };
}

/**
 * Get recommendation summary for banner display.
 *
 * @param {object} params
 * @param {number} params.currentAge
 * @param {number} params.retirementAge
 * @param {number} params.grossIncome - Current gross income (salary + bonus)
 * @param {string} params.strategy
 * @param {number} params.bridgeYears - Number of years in bridge period (50-59)
 * @param {number} params.annualConversion - Recommended annual conversion during bridge
 * @param {number} params.lifetimeSavings - Estimated lifetime tax savings
 * @returns {{ phase, message, callToAction, stats }}
 */
export function getRecommendationSummary({
  currentAge,
  retirementAge,
  grossIncome,
  strategy,
  bridgeYears,
  annualConversion,
  lifetimeSavings,
}) {
  const phase = getCurrentPhase(currentAge, retirementAge);
  const rates = currentMarginalRates(grossIncome);

  if (phase === CONVERSION_PHASES.WORKING) {
    const strategyLabel = strategy === CONVERSION_STRATEGIES.AGGRESSIVE ? '22% bracket' : '12% bracket';

    return {
      phase: 'working',
      message: `Don't convert yet. Your ~${(rates.allIn * 100).toFixed(1)}% all-in marginal rate today (${(rates.federal * 100).toFixed(0)}% federal + ${(rates.state * 100).toFixed(1)}% Delaware) is higher than your projected ~22% bridge period rate.`,
      callToAction: `Starting at age ${retirementAge}: Convert up to $${Math.round(annualConversion).toLocaleString()}/yr for ${bridgeYears} years`,
      stats: {
        currentMarginalRate: rates.allIn,
        bridgeMarginalRate: 0.22,
        annualConversion,
        bridgeYears,
        lifetimeSavings,
        strategyLabel,
      },
    };
  }

  if (phase === CONVERSION_PHASES.BRIDGE) {
    return {
      phase: 'bridge',
      message: `Convert now. You're in the optimal tax window with no earned income and low marginal rates.`,
      callToAction: `Convert up to $${Math.round(annualConversion).toLocaleString()} this year`,
      stats: {
        currentMarginalRate: 0.22,
        annualConversion,
        yearsRemaining: 60 - currentAge,
        lifetimeSavings,
      },
    };
  }

  if (phase === CONVERSION_PHASES.PRE_RMD) {
    return {
      phase: 'pre-rmd',
      message: `Convert remaining balance before RMDs at 73. SS income reduces available headroom.`,
      callToAction: `Convert remainder over next ${RMD_AGE - currentAge} years`,
      stats: {
        currentMarginalRate: 0.24,
        yearsUntilRMD: RMD_AGE - currentAge,
        lifetimeSavings,
      },
    };
  }

  return {
    phase: 'rmd',
    message: `RMDs have started. Conversion opportunity has passed.`,
    callToAction: null,
    stats: {},
  };
}
