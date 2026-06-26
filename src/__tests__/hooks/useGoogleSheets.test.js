/* global global */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import {
  useGoogleSheets,
  aggregateHoldingsByAccount,
  parseReturnRate,
  mergeWithSeed,
  SHEET_RANGE,
} from '../../hooks/useGoogleSheets.js';
import {
  ACCOUNTS as SEED_ACCOUNTS,
  TOTAL_PORTFOLIO as SEED_TOTAL,
  RETIREMENT_MILESTONES as SEED_MILESTONES,
  SPENDING_PLAN as SEED_SPENDING,
} from '../../data/accounts.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const HOLDINGS_HEADER = ['Ticker', 'Name', 'Account', 'Shares', 'Price', 'Market Value', 'Cost Basis', 'Annual Return'];

function holdingRow(account, value, { ticker = 'TEST', name = 'Test', shares = '1', price = '100', costBasis = '0', returnRate = '' } = {}) {
  return [ticker, name, account, shares, price, String(value), costBasis, returnRate];
}

// ---------------------------------------------------------------------------
// parseReturnRate — pure unit tests
// ---------------------------------------------------------------------------

describe('parseReturnRate', () => {
  it('returns null for empty/null input', () => {
    expect(parseReturnRate(null)).toBeNull();
    expect(parseReturnRate('')).toBeNull();
    expect(parseReturnRate(undefined)).toBeNull();
  });

  it('parses percentage string "13%"', () => {
    expect(parseReturnRate('13%')).toBeCloseTo(0.13, 4);
  });

  it('parses decimal string "0.13"', () => {
    expect(parseReturnRate('0.13')).toBeCloseTo(0.13, 4);
  });

  it('parses bare integer "13" as percentage', () => {
    expect(parseReturnRate('13')).toBeCloseTo(0.13, 4);
  });

  it('parses "17%" correctly', () => {
    expect(parseReturnRate('17%')).toBeCloseTo(0.17, 4);
  });

  it('returns null for non-numeric strings', () => {
    expect(parseReturnRate('n/a')).toBeNull();
    expect(parseReturnRate('TBD')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// aggregateHoldingsByAccount — pure unit tests
// ---------------------------------------------------------------------------

describe('aggregateHoldingsByAccount', () => {
  it('returns empty Map for empty input', () => {
    expect(aggregateHoldingsByAccount([])).toEqual(new Map());
    expect(aggregateHoldingsByAccount(null)).toEqual(new Map());
  });

  it('returns empty Map when only a header row is present', () => {
    expect(aggregateHoldingsByAccount([HOLDINGS_HEADER])).toEqual(new Map());
  });

  it('parses market value and return rate for a single row', () => {
    const rows = [HOLDINGS_HEADER, holdingRow('Scott Roth IRA', '505737.15', { returnRate: '17%' })];
    const map = aggregateHoldingsByAccount(rows);
    expect(map.get('scott roth ira').value).toBeCloseTo(505737.15, 2);
    expect(map.get('scott roth ira').returnRate).toBeCloseTo(0.17, 4);
  });

  it('aggregates multiple positions for the same account', () => {
    const rows = [
      HOLDINGS_HEADER,
      holdingRow('Scott Trad IRA', '50000', { returnRate: '13%' }),
      holdingRow('Scott Trad IRA', '64824.47'),
    ];
    const map = aggregateHoldingsByAccount(rows);
    expect(map.get('scott trad ira').value).toBeCloseTo(114824.47, 2);
  });

  it('takes return rate from the first row that has it', () => {
    const rows = [
      HOLDINGS_HEADER,
      holdingRow('Scott Trad IRA', '50000', { returnRate: '13%' }),
      holdingRow('Scott Trad IRA', '64824.47', { returnRate: '15%' }),
    ];
    const map = aggregateHoldingsByAccount(rows);
    expect(map.get('scott trad ira').returnRate).toBeCloseTo(0.13, 4);
  });

  it('sets returnRate to null when column H is absent', () => {
    const rows = [HOLDINGS_HEADER, holdingRow('Scott Roth IRA', '505737.15')];
    const map = aggregateHoldingsByAccount(rows);
    expect(map.get('scott roth ira').returnRate).toBeNull();
  });

  it('lowercases account names for case-insensitive matching', () => {
    const rows = [HOLDINGS_HEADER, holdingRow('BITCOIN', '90000')];
    const map = aggregateHoldingsByAccount(rows);
    expect(map.has('bitcoin')).toBe(true);
  });

  it('skips rows with empty account names', () => {
    const rows = [HOLDINGS_HEADER, holdingRow('', '99999'), holdingRow('Bitcoin', '90000')];
    const map = aggregateHoldingsByAccount(rows);
    expect(map.size).toBe(1);
  });

  it('skips rows with unparseable market values', () => {
    const rows = [HOLDINGS_HEADER, holdingRow('Options', 'n/a'), holdingRow('Bitcoin', '90000')];
    const map = aggregateHoldingsByAccount(rows);
    expect(map.has('options')).toBe(false);
    expect(map.has('bitcoin')).toBe(true);
  });

  it('aggregates all 9 seed accounts when each has one position', () => {
    const rows = [
      HOLDINGS_HEADER,
      ...SEED_ACCOUNTS.map((a) => holdingRow(a.name, a.value)),
    ];
    const map = aggregateHoldingsByAccount(rows);
    expect(map.size).toBe(9);
  });
});

// ---------------------------------------------------------------------------
// mergeWithSeed — pure unit tests
// ---------------------------------------------------------------------------

describe('mergeWithSeed', () => {
  it('overlays live value onto matching seed account', () => {
    const valueMap = new Map([['scott roth ira', { value: 600000, returnRate: null }]]);
    const result = mergeWithSeed(SEED_ACCOUNTS, valueMap);
    const account = result.find((a) => a.name === 'Scott Roth IRA');
    expect(account.value).toBe(600000);
  });

  it('overlays live return rate onto matching seed account', () => {
    const valueMap = new Map([['scott roth ira', { value: 600000, returnRate: 0.17 }]]);
    const result = mergeWithSeed(SEED_ACCOUNTS, valueMap);
    const account = result.find((a) => a.name === 'Scott Roth IRA');
    expect(account.returnRate).toBeCloseTo(0.17, 4);
  });

  it('keeps seed returnRate when live returnRate is null', () => {
    const seedRate = SEED_ACCOUNTS.find((a) => a.name === 'Scott Roth IRA').returnRate;
    const valueMap = new Map([['scott roth ira', { value: 600000, returnRate: null }]]);
    const result = mergeWithSeed(SEED_ACCOUNTS, valueMap);
    expect(result.find((a) => a.name === 'Scott Roth IRA').returnRate).toBe(seedRate);
  });

  it('keeps seed value for unmatched accounts', () => {
    const valueMap = new Map();
    const result = mergeWithSeed(SEED_ACCOUNTS, valueMap);
    expect(result[0].value).toBe(SEED_ACCOUNTS[0].value);
  });

  it('preserves all non-overridden fields from seed', () => {
    const valueMap = new Map([['river', { value: 95000, returnRate: 0.2 }]]);
    const result = mergeWithSeed(SEED_ACCOUNTS, valueMap);
    const btc = result.find((a) => a.id === 'bitcoin');
    expect(btc.value).toBe(95000);
    expect(btc.type).toBe('Crypto');
    expect(btc.earlyPenalty).toBe(false);
  });

  it('does not mutate the original seed array', () => {
    const originalValue = SEED_ACCOUNTS[0].value;
    const valueMap = new Map([[SEED_ACCOUNTS[0].name.toLowerCase(), { value: 999999, returnRate: null }]]);
    mergeWithSeed(SEED_ACCOUNTS, valueMap);
    expect(SEED_ACCOUNTS[0].value).toBe(originalValue);
  });

  it('totalValue computed from merged accounts reflects live values', () => {
    const valueMap = new Map([['scott roth ira', { value: 600000, returnRate: null }]]);
    const merged = mergeWithSeed(SEED_ACCOUNTS, valueMap);
    const total = merged.reduce((s, a) => s + a.value, 0);
    const seedTotal = SEED_ACCOUNTS.reduce((s, a) => s + a.value, 0);
    expect(total).toBeCloseTo(seedTotal - 505737.15 + 600000, 2);
  });
});

// ---------------------------------------------------------------------------
// useGoogleSheets hook — integration tests with fetch mock
// ---------------------------------------------------------------------------

function makeRows(...accounts) {
  return [
    HOLDINGS_HEADER,
    ...accounts.map(([name, value, returnRate = '']) => holdingRow(name, value, { returnRate })),
  ];
}

function makeFetchSuccess(rows) {
  return vi.fn().mockResolvedValueOnce({
    ok: true,
    json: async () => ({ values: rows }),
  });
}

beforeEach(() => vi.unstubAllEnvs());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useGoogleSheets — no API key', () => {
  it('resolves immediately to seed data with isUsingFallback=true, no fetch', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', '');
    vi.stubGlobal('fetch', vi.fn());

    const { result } = renderHook(() => useGoogleSheets());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.isUsingFallback).toBe(true);
    expect(result.current.accounts).toBe(SEED_ACCOUNTS);
    expect(result.current.totalValue).toBe(SEED_TOTAL);
    expect(result.current.error).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe('useGoogleSheets — live data', () => {
  it('calls the correct values.get URL', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    vi.stubGlobal('fetch', makeFetchSuccess(makeRows(['Scott Roth IRA', 505737.15])));

    const { result } = renderHook(() => useGoogleSheets());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const url = decodeURIComponent(global.fetch.mock.calls[0][0]);
    expect(url).toContain('1Vm7K-fPOeUW1ueEEoKdAj1fB7fcV4-3w2s7stZJ64Nc');
    expect(url).toContain('key=test-key');
    expect(url).toContain(SHEET_RANGE);
  });

  it('merges live value and return rate over seed metadata', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    const rows = makeRows(
      ['Scott Roth IRA', 600000, '17%'],
      ['Joint Brokerage', 400000, '15.5%'],
    );
    vi.stubGlobal('fetch', makeFetchSuccess(rows));

    const { result } = renderHook(() => useGoogleSheets());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.isUsingFallback).toBe(false);
    const roth = result.current.accounts.find((a) => a.name === 'Scott Roth IRA');
    expect(roth.value).toBe(600000);
    expect(roth.returnRate).toBeCloseTo(0.17, 4);
    expect(roth.type).toBe('Roth IRA');
  });

  it('aggregates multiple positions into one account total', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    const rows = [
      HOLDINGS_HEADER,
      holdingRow('Scott Roth IRA', '300000', { returnRate: '17%' }),
      holdingRow('Scott Roth IRA', '205737.15'),
    ];
    vi.stubGlobal('fetch', makeFetchSuccess(rows));

    const { result } = renderHook(() => useGoogleSheets());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const roth = result.current.accounts.find((a) => a.name === 'Scott Roth IRA');
    expect(roth.value).toBeCloseTo(505737.15, 2);
    expect(roth.returnRate).toBeCloseTo(0.17, 4);
  });

  it('computes totalValue from merged accounts', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    const rows = makeRows(...SEED_ACCOUNTS.map((a) => [a.name, a.value + 1000]));
    vi.stubGlobal('fetch', makeFetchSuccess(rows));

    const { result } = renderHook(() => useGoogleSheets());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.totalValue).toBeCloseTo(SEED_TOTAL + 9000, 2);
  });

  it('milestones and spendingPlan always come from seed', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    vi.stubGlobal('fetch', makeFetchSuccess(makeRows(['Scott Roth IRA', 505737.15])));

    const { result } = renderHook(() => useGoogleSheets());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.milestones).toBe(SEED_MILESTONES);
    expect(result.current.spendingPlan).toBe(SEED_SPENDING);
  });

  it('sets lastUpdated to a Date on success', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    vi.stubGlobal('fetch', makeFetchSuccess(makeRows(['Scott Roth IRA', 505737.15])));

    const { result } = renderHook(() => useGoogleSheets());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.lastUpdated).toBeInstanceOf(Date);
  });
});

describe('useGoogleSheets — refresh', () => {
  it('re-fetches when refresh() is called', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    const mockFetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ values: makeRows(['Scott Roth IRA', 505737.15]) }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ values: makeRows(['Scott Roth IRA', 600000]) }) });
    vi.stubGlobal('fetch', mockFetch);

    const { result } = renderHook(() => useGoogleSheets());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.accounts.find((a) => a.name === 'Scott Roth IRA').value).toBeCloseTo(505737.15, 2);

    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.accounts.find((a) => a.name === 'Scott Roth IRA').value).toBe(600000));
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});

describe('useGoogleSheets — fallback cases', () => {
  it('falls back on network error', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('Network failure')));

    const { result } = renderHook(() => useGoogleSheets());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.isUsingFallback).toBe(true);
    expect(result.current.error).toMatch(/Network failure/);
    expect(result.current.accounts).toBe(SEED_ACCOUNTS);
  });

  it('falls back on HTTP 403', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: false, status: 403, statusText: 'Forbidden' }));

    const { result } = renderHook(() => useGoogleSheets());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.isUsingFallback).toBe(true);
    expect(result.current.error).toMatch(/403/);
  });

  it('falls back when sheet returns no parseable rows', async () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    vi.stubGlobal('fetch', makeFetchSuccess([HOLDINGS_HEADER]));

    const { result } = renderHook(() => useGoogleSheets());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.isUsingFallback).toBe(true);
    expect(result.current.error).toBeTruthy();
  });

  it('seed data is visible immediately while loading', () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));

    const { result } = renderHook(() => useGoogleSheets());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.accounts).toBe(SEED_ACCOUNTS);
    expect(result.current.totalValue).toBe(SEED_TOTAL);
  });

  it('aborts fetch on unmount', () => {
    vi.stubEnv('VITE_GOOGLE_API_KEY', 'test-key');
    const abortSpy = vi.fn();
    vi.stubGlobal('AbortController', vi.fn(() => ({ abort: abortSpy, signal: {} })));
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => {})));

    const { unmount } = renderHook(() => useGoogleSheets());
    unmount();

    expect(abortSpy).toHaveBeenCalledOnce();
  });
});
