import { useState, useEffect } from 'react';
import { HOLDINGS as SEED_HOLDINGS } from '../data/holdings.js';

const SHEET_ID = '1Vm7K-fPOeUW1ueEEoKdAj1fB7fcV4-3w2s7stZJ64Nc';
const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

/**
 * Expected Holdings tab layout (adjust range if columns differ):
 *   A = Ticker   B = Name   C = Account   D = Shares   E = Price   F = Market Value   G = Cost Basis
 * Row 1 is a header row and is skipped.
 */
export const HOLDINGS_RANGE = 'Holdings!A:G';

/** "$1,234.56" | "1234.56" → number */
function parseCurrency(val) {
  if (val == null || val === '') return 0;
  const n = parseFloat(String(val).replace(/[$,]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Parse raw Google Sheets rows into holding objects.
 *
 * @param {string[][]} rows
 * @returns {object[]}
 */
export function parseHoldings(rows) {
  if (!Array.isArray(rows) || rows.length < 2) return [];
  return rows
    .slice(1)
    .filter(([ticker]) => ticker && ticker.trim())
    .map(([ticker, name, account, shares, price, value, costBasis], i) => ({
      id: String(i + 1),
      ticker: ticker.trim().toUpperCase(),
      name: (name ?? '').trim(),
      account: (account ?? '').trim(),
      shares: parseCurrency(shares),
      price: parseCurrency(price),
      value: parseCurrency(value),
      costBasis: parseCurrency(costBasis),
    }))
    .filter((h) => h.value > 0 || h.shares > 0);
}

/**
 * Fetch holdings from the Holdings tab of the Google Sheet.
 * Falls back to seed data when the API key is missing or the fetch fails.
 *
 * @returns {{
 *   holdings: object[],
 *   isLoading: boolean,
 *   isUsingFallback: boolean,
 *   error: string | null,
 *   refresh: () => void,
 * }}
 */
export function useHoldings() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [state, setState] = useState({
    holdings: SEED_HOLDINGS,
    isLoading: true,
    isUsingFallback: false,
    error: null,
  });

  const refresh = () => {
    setState((s) => ({ ...s, isLoading: true, error: null }));
    setRefreshKey((k) => k + 1);
  };

  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;

    if (!apiKey) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState((s) => ({ ...s, isLoading: false, isUsingFallback: true }));
      return;
    }

    const controller = new AbortController();

    async function load() {
      try {
        const url = `${SHEETS_BASE}/${SHEET_ID}/values/${encodeURIComponent(HOLDINGS_RANGE)}?key=${apiKey}`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`Sheets API ${res.status}`);

        const { values } = await res.json();
        const holdings = parseHoldings(values ?? []);

        if (holdings.length === 0) {
          throw new Error('No holdings found — check HOLDINGS_RANGE matches your Holdings tab');
        }

        setState({ holdings, isLoading: false, isUsingFallback: false, error: null });
      } catch (err) {
        if (err.name === 'AbortError') return;
        setState({ holdings: SEED_HOLDINGS, isLoading: false, isUsingFallback: true, error: err.message });
      }
    }

    load();
    return () => controller.abort();
  }, [refreshKey]);

  return { ...state, refresh };
}
