import { useState, useEffect } from 'react';
import {
  ACCOUNTS as SEED_ACCOUNTS,
  TOTAL_PORTFOLIO as SEED_TOTAL,
  RETIREMENT_MILESTONES as SEED_MILESTONES,
  SPENDING_PLAN as SEED_SPENDING,
} from '../data/accounts.js';

const SHEET_ID = '1Vm7K-fPOeUW1ueEEoKdAj1fB7fcV4-3w2s7stZJ64Nc';
const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

/**
 * Holdings tab layout (columns A–H):
 *   A = Ticker   B = Name   C = Account   D = Shares   E = Price
 *   F = Market Value   G = Cost Basis   H = Annual Return (per account)
 * Row 1 is a header row and is skipped.
 */
export const SHEET_RANGE = 'Holdings!A:H';

/** "$1,234.56" | "1234.56" → number, or null if unparseable. */
function parseCurrency(val) {
  if (val == null || val === '') return null;
  const n = parseFloat(String(val).replace(/[$,]/g, ''));
  return Number.isFinite(n) ? n : null;
}

/**
 * Parse an annual return rate from the sheet.
 * Accepts "13%", "0.13", or "13" (treated as 13%).
 *
 * @param {string | undefined} val
 * @returns {number | null}
 */
export function parseReturnRate(val) {
  if (val == null || val === '') return null;
  const s = String(val).trim();
  if (s.endsWith('%')) {
    const n = parseFloat(s.slice(0, -1));
    return Number.isFinite(n) ? n / 100 : null;
  }
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return null;
  return n > 1 ? n / 100 : n;
}

/**
 * Aggregate market values and return rates from Holdings rows by account name.
 * Row 0 (header) is skipped. Return rate is taken from the first row of each
 * account where column H is non-empty (all rows for an account share the same rate).
 *
 * @param {string[][]} rows
 * @returns {Map<string, { value: number, returnRate: number | null }>}
 */
export function aggregateHoldingsByAccount(rows) {
  if (!Array.isArray(rows) || rows.length < 2) return new Map();
  const map = new Map();
  rows.slice(1).forEach((row) => {
    const account = row[2]; // column C = Account
    const value = row[5];   // column F = Market Value
    const returnRaw = row[7]; // column H = Annual Return
    if (!account || !account.trim()) return;
    const parsed = parseCurrency(value);
    if (parsed === null) return;
    const key = account.trim().toLowerCase();
    const existing = map.get(key) ?? { value: 0, returnRate: null };
    map.set(key, {
      value: existing.value + parsed,
      returnRate: existing.returnRate ?? parseReturnRate(returnRaw),
    });
  });
  return map;
}

/**
 * Overlay live values and return rates from the Holdings sheet onto seed accounts.
 * Accounts are matched by name (case-insensitive). Seed accounts with no
 * matching Holdings rows keep their seed values unchanged.
 *
 * @param {typeof SEED_ACCOUNTS} seedAccounts
 * @param {Map<string, { value: number, returnRate: number | null }>} valueMap
 * @returns {typeof SEED_ACCOUNTS}
 */
export function mergeWithSeed(seedAccounts, valueMap) {
  return seedAccounts.map((account) => {
    const live = valueMap.get(account.name.toLowerCase());
    if (live === undefined) return account;
    return {
      ...account,
      value: live.value,
      ...(live.returnRate !== null && { returnRate: live.returnRate }),
    };
  });
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

const SEED_STATE = {
  accounts: SEED_ACCOUNTS,
  totalValue: SEED_TOTAL,
  milestones: SEED_MILESTONES,
  spendingPlan: SEED_SPENDING,
};

/**
 * Fetch live account balances and return rates by aggregating the Holdings tab
 * from the Google Sheet, then merge them over seed account metadata.
 * Accounts not present in Holdings keep their seed values.
 *
 * Falls back to full seed data when:
 *   - VITE_GOOGLE_API_KEY is not set
 *   - The fetch fails (network error or non-2xx response)
 *   - The returned values cannot be parsed
 *
 * @returns {{
 *   accounts: object[],
 *   totalValue: number,
 *   milestones: object[],
 *   spendingPlan: object[],
 *   isLoading: boolean,
 *   error: string | null,
 *   isUsingFallback: boolean,
 *   lastUpdated: Date | null,
 *   refresh: () => void,
 * }}
 */
export function useGoogleSheets() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [state, setState] = useState({
    ...SEED_STATE,
    isLoading: true,
    error: null,
    isUsingFallback: false,
    lastUpdated: null,
  });

  const refresh = () => {
    setState((s) => ({ ...s, isLoading: true, error: null }));
    setRefreshKey((k) => k + 1);
  };

  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;

    if (!apiKey) {
      setState((s) => ({ ...s, isLoading: false, isUsingFallback: true }));
      return;
    }

    const controller = new AbortController();

    async function load() {
      try {
        const url = `${SHEETS_BASE}/${SHEET_ID}/values/${encodeURIComponent(SHEET_RANGE)}?key=${apiKey}`;
        const res = await fetch(url, { signal: controller.signal });

        if (!res.ok) {
          throw new Error(`Google Sheets API returned ${res.status} ${res.statusText}`);
        }

        const { values } = await res.json();
        const valueMap = aggregateHoldingsByAccount(values ?? []);

        if (valueMap.size === 0) {
          throw new Error(
            'No account values found — verify your Holdings tab has data in columns A–H'
          );
        }

        const accounts = mergeWithSeed(SEED_ACCOUNTS, valueMap);
        const totalValue = accounts.reduce((sum, a) => sum + a.value, 0);

        setState({
          accounts,
          totalValue,
          milestones: SEED_MILESTONES,
          spendingPlan: SEED_SPENDING,
          isLoading: false,
          error: null,
          isUsingFallback: false,
          lastUpdated: new Date(),
        });
      } catch (err) {
        if (err.name === 'AbortError') return;
        setState((s) => ({
          ...s,
          ...SEED_STATE,
          isLoading: false,
          error: err.message,
          isUsingFallback: true,
          lastUpdated: null,
        }));
      }
    }

    load();
    return () => controller.abort();
  }, [refreshKey]);

  return { ...state, refresh };
}
