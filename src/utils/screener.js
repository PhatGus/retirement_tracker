import configuredThresholds from '../config/screener-thresholds.json';

/**
 * Saul-style screening thresholds.
 * Values come from src/config/screener-thresholds.json — drop in optimizer
 * output there to update the screener without touching code.
 */
export const SAUL_THRESHOLDS = {
  revenueGrowthYoY: configuredThresholds.revenueGrowthYoY,
  grossMargin:      configuredThresholds.grossMargin,
  ruleOf40:         configuredThresholds.ruleOf40,
  nrr:              configuredThresholds.nrr,
};

/**
 * Compute Saul-style growth metrics from FMP quarterly financial statements.
 *
 * @param {object[]} income - quarterly income statements, most recent first
 * @param {object[]} cashFlow - quarterly cash flow statements, most recent first
 * @returns {{ revenueGrowthYoY: number|null, revenueGrowthQoQ: number|null, grossMargin: number|null, fcfMargin: number|null, ruleOf40: number|null } | null}
 */
export function computeGrowthMetrics(income, cashFlow) {
  if (!Array.isArray(income) || income.length < 2) return null;

  const current     = income[0]; // most recent quarter
  const priorQuarter = income[1]; // one quarter ago
  const priorYear   = income[4] ?? null; // same quarter last year

  const revenueGrowthYoY = priorYear?.revenue
    ? (current.revenue - priorYear.revenue) / Math.abs(priorYear.revenue)
    : null;

  const revenueGrowthQoQ = priorQuarter?.revenue
    ? (current.revenue - priorQuarter.revenue) / Math.abs(priorQuarter.revenue)
    : null;

  const grossMargin = current.revenue > 0 ? current.grossProfit / current.revenue : null;

  const cf = cashFlow?.[0];
  const fcf = cf != null
    ? cf.operatingCashFlow - Math.abs(cf.capitalExpenditure ?? 0)
    : null;
  const fcfMargin = fcf != null && current.revenue > 0 ? fcf / current.revenue : null;

  const ruleOf40 =
    revenueGrowthYoY != null && fcfMargin != null
      ? revenueGrowthYoY * 100 + fcfMargin * 100
      : null;

  return { revenueGrowthYoY, revenueGrowthQoQ, grossMargin, fcfMargin, ruleOf40 };
}

/**
 * Re-run growth metrics as of N quarters ago by shifting the data window.
 * Requires income.length >= quartersAgo + 5 and cashFlow.length >= quartersAgo + 1.
 * Returns null if insufficient history.
 *
 * @param {object[]} income
 * @param {object[]} cashFlow
 * @param {number} quartersAgo
 * @returns {ReturnType<typeof computeGrowthMetrics>}
 */
export function computeHistoricalMetrics(income, cashFlow, quartersAgo) {
  return computeGrowthMetrics(
    income.slice(quartersAgo),
    cashFlow.slice(quartersAgo),
  );
}

/**
 * Score a stock 0–4 against Saul's criteria.
 *
 * @param {{ revenueGrowthYoY: number|null, grossMargin: number|null, ruleOf40: number|null } | null} metrics
 * @param {number|null} nrr
 * @returns {number}
 */
export function saulScore(metrics, nrr) {
  if (!metrics) return 0;
  let score = 0;
  if (metrics.revenueGrowthYoY != null && metrics.revenueGrowthYoY >= SAUL_THRESHOLDS.revenueGrowthYoY) score++;
  if (metrics.grossMargin != null && metrics.grossMargin >= SAUL_THRESHOLDS.grossMargin) score++;
  if (metrics.ruleOf40 != null && metrics.ruleOf40 >= SAUL_THRESHOLDS.ruleOf40) score++;
  if (nrr != null && nrr >= SAUL_THRESHOLDS.nrr) score++;
  return score;
}
