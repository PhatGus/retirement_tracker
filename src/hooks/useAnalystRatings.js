import { useState, useEffect } from 'react';

const FINNHUB_BASE = 'https://finnhub.io/api/v1';

/**
 * Derive a single consensus label from a Finnhub recommendation object.
 * Score weights: strongBuy=+2, buy=+1, hold=0, sell=-1, strongSell=-2.
 *
 * @param {{ strongBuy:number, buy:number, hold:number, sell:number, strongSell:number }} rec
 * @returns {'Strong Buy'|'Buy'|'Hold'|'Sell'|'Strong Sell'|null}
 */
export function deriveConsensus(rec) {
  const total = rec.strongBuy + rec.buy + rec.hold + rec.sell + rec.strongSell;
  if (total === 0) return null;
  const score =
    (rec.strongBuy * 2 + rec.buy * 1 + rec.hold * 0 + rec.sell * -1 + rec.strongSell * -2) / total;
  if (score > 1.2) return 'Strong Buy';
  if (score > 0.3) return 'Buy';
  if (score > -0.3) return 'Hold';
  if (score > -1.2) return 'Sell';
  return 'Strong Sell';
}

const DELAY_MS = 250;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Fetch analyst recommendation trends from Finnhub for a list of tickers.
 * Requires VITE_FINNHUB_API_KEY in .env.local (free tier: finnhub.io).
 * Returns an empty map and isDisabled=true when the key is absent.
 * ETFs typically return no analyst data — those entries will be absent from the map.
 *
 * @param {string[]} tickers
 * @returns {{
 *   ratings: Record<string, { consensus: string, strongBuy:number, buy:number, hold:number, sell:number, strongSell:number }>,
 *   isLoading: boolean,
 *   isDisabled: boolean,
 *   error: string | null,
 *   refresh: () => void,
 * }}
 */
export function useAnalystRatings(tickers) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [state, setState] = useState({ ratings: {}, isLoading: false, isDisabled: false, error: null });

  const tickerKey = tickers.slice().sort().join(',');

  useEffect(() => {
    const apiKey = import.meta.env.VITE_FINNHUB_API_KEY;
    if (!apiKey || tickers.length === 0) {
      setState({ ratings: {}, isLoading: false, isDisabled: !apiKey, error: null });
      return;
    }

    setState((s) => ({ ...s, isLoading: true, error: null }));
    let cancelled = false;

    async function fetchAll() {
      const result = {};
      try {
        for (const ticker of tickers) {
          if (cancelled) break;
          const url = `${FINNHUB_BASE}/stock/recommendation?symbol=${ticker}&token=${apiKey}`;
          const res = await fetch(url);
          if (!res.ok) continue;
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            const rec = data[0];
            const consensus = deriveConsensus(rec);
            if (consensus) {
              result[ticker] = {
                consensus,
                strongBuy: rec.strongBuy,
                buy: rec.buy,
                hold: rec.hold,
                sell: rec.sell,
                strongSell: rec.strongSell,
              };
            }
          }
          await sleep(DELAY_MS);
        }
      } catch (err) {
        if (!cancelled) setState((s) => ({ ...s, isLoading: false, error: err.message }));
        return;
      }
      if (!cancelled) setState({ ratings: result, isLoading: false, isDisabled: false, error: null });
    }

    fetchAll();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickerKey, refreshKey]);

  return { ...state, refresh: () => setRefreshKey((k) => k + 1) };
}
