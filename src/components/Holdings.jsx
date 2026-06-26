import { useState, useMemo } from 'react';
import { useHoldings } from '../hooks/useHoldings.js';
import { useAnalystRatings } from '../hooks/useAnalystRatings.js';
import { formatCurrency } from '../utils/formatters.js';

const CONSENSUS_STYLE = {
  'Strong Buy': 'bg-emerald-700 text-white',
  'Buy':        'bg-emerald-100 text-emerald-800',
  'Hold':       'bg-amber-100 text-amber-800',
  'Sell':       'bg-orange-100 text-orange-800',
  'Strong Sell':'bg-red-600 text-white',
};

function ConsensusBadge({ consensus }) {
  if (!consensus) return <span className="text-gray-300 text-xs">—</span>;
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${CONSENSUS_STYLE[consensus] ?? 'bg-gray-100 text-gray-600'}`}>
      {consensus}
    </span>
  );
}

function RatingsDetail({ rating }) {
  if (!rating) return null;
  const { strongBuy, buy, hold, sell, strongSell } = rating;
  const total = strongBuy + buy + hold + sell + strongSell;
  return (
    <div className="text-xs text-gray-400 mt-0.5">
      {total} analysts · {strongBuy + buy} buy · {hold} hold · {sell + strongSell} sell
    </div>
  );
}

function AccountGroup({ name, holdings, totalPortfolioValue, ratings }) {
  const accountTotal = holdings.reduce((s, h) => s + h.value, 0);
  const accountPct = totalPortfolioValue > 0 ? accountTotal / totalPortfolioValue : 0;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Account header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-gray-900">{name}</span>
          <span className="text-xs text-gray-500">{holdings.length} position{holdings.length !== 1 ? 's' : ''}</span>
        </div>
        <div className="text-right">
          <span className="font-semibold text-gray-900 tabular-nums">{formatCurrency(accountTotal)}</span>
          <span className="text-xs text-gray-400 ml-2">{(accountPct * 100).toFixed(1)}% of portfolio</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-gray-100 text-left">
              <th className="px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">Ticker</th>
              <th className="px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">Name</th>
              <th className="px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide text-right">Shares</th>
              <th className="px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide text-right">Price</th>
              <th className="px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide text-right">Value</th>
              <th className="px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide text-right">% Portfolio</th>
              <th className="px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide text-center">Analyst</th>
              <th className="px-4 py-2.5 w-8" />
            </tr>
          </thead>
          <tbody>
            {holdings.map((h) => {
              const pct = totalPortfolioValue > 0 ? h.value / totalPortfolioValue : 0;
              const isHighConcentration = pct > 0.15;
              const rating = ratings[h.ticker];
              return (
                <tr key={h.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <span className="font-mono font-semibold text-gray-900">{h.ticker}</span>
                    {isHighConcentration && (
                      <span className="ml-1.5 text-xs text-amber-600" title="High concentration (>15% of portfolio)">⚠</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-700 max-w-48 truncate">{h.name || '—'}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-700">
                    {h.shares > 0 ? h.shares.toLocaleString(undefined, { maximumFractionDigits: 4 }) : '—'}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-500">
                    {h.price > 0 ? formatCurrency(h.price) : '—'}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium text-gray-900">
                    {formatCurrency(h.value)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-500">
                    {(pct * 100).toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div>
                      <ConsensusBadge consensus={rating?.consensus} />
                      <RatingsDetail rating={rating} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <a
                      href={`https://finance.yahoo.com/quote/${h.ticker}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-300 hover:text-emerald-600 text-sm"
                      title={`Open ${h.ticker} on Yahoo Finance`}
                    >
                      ↗
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Holdings() {
  const { holdings, isLoading, isUsingFallback, error, refresh } = useHoldings();
  const [search, setSearch] = useState('');

  const tickers = useMemo(() => [...new Set(holdings.map((h) => h.ticker))], [holdings]);
  const { ratings, isLoading: ratingsLoading, isDisabled, refresh: refreshRatings } = useAnalystRatings(tickers);

  const totalValue = holdings.reduce((s, h) => s + h.value, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? holdings.filter((h) => h.ticker.toLowerCase().includes(q) || h.name.toLowerCase().includes(q) || h.account.toLowerCase().includes(q))
      : holdings;
  }, [holdings, search]);

  // Group filtered holdings by account, preserving insertion order.
  const accountGroups = useMemo(() => {
    const map = new Map();
    for (const h of filtered) {
      const key = h.account || 'Unassigned';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(h);
    }
    // Sort accounts by total value descending.
    return [...map.entries()]
      .map(([name, items]) => ({ name, items, total: items.reduce((s, h) => s + h.value, 0) }))
      .sort((a, b) => b.total - a.total);
  }, [filtered]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Search ticker, name, or account…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-48 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
        />
        <button
          onClick={() => { refresh(); refreshRatings(); }}
          className="text-sm border border-gray-300 rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-50"
        >
          Refresh
        </button>
        {isDisabled && (
          <span className="text-xs text-gray-400">
            Add <code className="bg-gray-100 px-1 rounded">VITE_FINNHUB_API_KEY</code> to .env.local for analyst ratings
          </span>
        )}
        {ratingsLoading && (
          <span className="text-xs text-gray-400 flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-gray-300 animate-pulse" />
            Fetching ratings…
          </span>
        )}
      </div>

      {/* Fallback banner */}
      {isUsingFallback && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {error
            ? <><strong>Holdings error:</strong> {error}</>
            : <><strong>No live holdings data</strong> — add a <em>Holdings</em> tab to your Google Sheet (columns: Ticker · Name · Account · Shares · Market Value · Cost Basis) and set VITE_GOOGLE_API_KEY.</>
          }
        </div>
      )}

      {/* Summary bar */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Accounts', value: accountGroups.length },
          { label: 'Positions', value: filtered.length },
          { label: 'Total Value', value: formatCurrency(totalValue) },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-center">
            <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
            <p className="text-lg font-bold text-gray-900 mt-0.5">{value}</p>
          </div>
        ))}
      </div>

      {/* Account groups */}
      {isLoading ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center text-sm text-gray-400">
          Loading holdings…
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center text-sm text-gray-400">
          No holdings match "{search}"
        </div>
      ) : (
        accountGroups.map(({ name, items }) => (
          <AccountGroup
            key={name}
            name={name}
            holdings={items}
            totalPortfolioValue={totalValue}
            ratings={ratings}
          />
        ))
      )}

      <p className="text-xs text-gray-400">
        ⚠ = position exceeds 15% of total portfolio · Analyst data from Finnhub (free tier) · ETFs typically have no analyst consensus
      </p>
    </div>
  );
}
