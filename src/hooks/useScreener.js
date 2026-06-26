import { useState, useCallback } from 'react';
import { screenStocks, getIncomeStatements, getCashFlowStatements, getStockPriceChange } from '../services/fmp.js';
import { fetchEdgarMetrics } from '../services/edgar.js';
import { computeGrowthMetrics, computeHistoricalMetrics, saulScore } from '../utils/screener.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PRE_FILTER_GROWTH = 0.15;
const PRE_FILTER_MARGIN = 0.55;
const FMP_BATCH_SIZE = 15;  // parallel companies per batch — well under 3,000 calls/min

async function fetchStockData(stock, fmpKey) {
  const [income, cashFlow, priceChanges] = await Promise.all([
    getIncomeStatements(stock.symbol, fmpKey),
    getCashFlowStatements(stock.symbol, fmpKey),
    getStockPriceChange(stock.symbol, fmpKey),
  ]);
  const pc = Array.isArray(priceChanges) ? priceChanges[0] : null;
  return {
    ...stock,
    metrics: computeGrowthMetrics(income, cashFlow),
    metrics6mo: computeHistoricalMetrics(income, cashFlow, 2),
    metrics1yr: computeHistoricalMetrics(income, cashFlow, 4),
    priceReturn: pc ? { ytd: pc['ytd'] ?? null, oneYear: pc['1Y'] ?? null, threeYear: pc['3Y'] ?? null } : null,
    nrr: null,
    customers: null,
  };
}

/**
 * Orchestrates the Saul-style screener scan.
 *
 * @param {string[]} ownedTickers - tickers already held, used to flag results
 */
export function useScreener(ownedTickers = []) {
  const [results, setResults] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState({ step: '', pct: 0 });
  const [error, setError] = useState(null);
  const [hasRun, setHasRun] = useState(false);

  const fmpKey = import.meta.env.VITE_FMP_API_KEY;
  const isDisabled = !fmpKey;

  const scan = useCallback(async () => {
    if (!fmpKey) return;
    setIsScanning(true);
    setError(null);
    setResults([]);

    try {
      // 1. Fetch candidate lists from NASDAQ + NYSE Technology in parallel
      setProgress({ step: 'Fetching candidates…', pct: 5 });
      const [nasdaqRaw, nyseRaw] = await Promise.all([
        screenStocks(fmpKey, { exchange: 'NASDAQ', minMarketCap: 500e6, limit: 500 }),
        screenStocks(fmpKey, { exchange: 'NYSE', sector: 'Technology', minMarketCap: 1e9, limit: 200 }),
      ]);
      if (!Array.isArray(nasdaqRaw) || nasdaqRaw.length === 0) throw new Error('FMP screener returned no candidates — check your API key');
      // Deduplicate by symbol (NYSE list can overlap with NASDAQ dual-listings)
      const seen = new Set();
      const candidates = [...(nasdaqRaw ?? []), ...(nyseRaw ?? [])]
        .filter((s) => { if (seen.has(s.symbol)) return false; seen.add(s.symbol); return true; })
        .sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));

      // 2. Fetch financials in parallel batches
      const enriched = [];
      for (let i = 0; i < candidates.length; i += FMP_BATCH_SIZE) {
        const batch = candidates.slice(i, i + FMP_BATCH_SIZE);
        setProgress({
          step: `Financials: ${batch[0].symbol}… (${i + 1}–${Math.min(i + FMP_BATCH_SIZE, candidates.length)}/${candidates.length})`,
          pct: 8 + (i / candidates.length) * 47,
        });
        const batchResults = await Promise.all(
          batch.map((stock) =>
            fetchStockData(stock, fmpKey).catch(() => ({
              ...stock, metrics: null, metrics6mo: null, metrics1yr: null, priceReturn: null, nrr: null, customers: null,
            }))
          )
        );
        enriched.push(...batchResults);
      }

      // 3. EDGAR NRR for stocks passing pre-filter
      const edgarCandidates = enriched.filter(
        (s) => s.metrics?.revenueGrowthYoY >= PRE_FILTER_GROWTH && s.metrics?.grossMargin >= PRE_FILTER_MARGIN
      );

      for (let i = 0; i < edgarCandidates.length; i++) {
        const stock = edgarCandidates[i];
        setProgress({
          step: `SEC filings: ${stock.symbol} (${i + 1}/${edgarCandidates.length})`,
          pct: 55 + (i / Math.max(edgarCandidates.length, 1)) * 40,
        });
        try {
          const edgar = await fetchEdgarMetrics(stock.symbol);
          Object.assign(stock, edgar);
        } catch { /* NRR stays null */ }
        await sleep(100);
      }

      // 4. Score, flag owned, sort
      const scored = enriched
        .filter((s) => s.metrics != null)
        .map((s) => ({ ...s, saulScore: saulScore(s.metrics, s.nrr), isOwned: ownedTickers.includes(s.symbol) }))
        .sort((a, b) => b.saulScore - a.saulScore || (b.metrics.ruleOf40 ?? -Infinity) - (a.metrics.ruleOf40 ?? -Infinity));

      setResults(scored);
      setHasRun(true);
      setProgress({ step: `Done — ${scored.length} results`, pct: 100 });
    } catch (err) {
      setError(err.message);
      setHasRun(true);
    } finally {
      setIsScanning(false);
    }
  }, [fmpKey, ownedTickers]);

  return { results, isScanning, progress, error, isDisabled, hasRun, scan };
}
