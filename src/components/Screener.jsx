import { useMemo } from 'react';
import { useHoldings } from '../hooks/useHoldings.js';
import { useScreener } from '../hooks/useScreener.js';
import { SAUL_THRESHOLDS, saulScore } from '../utils/screener.js';
import thresholdConfig from '../config/screener-thresholds.json';

const pct = (v, dec = 1) => v == null ? '—' : `${(v * 100).toFixed(dec)}%`;
const num = (v, dec = 1) => v == null ? '—' : v.toFixed(dec);

function ReturnCell({ value }) {
  if (value == null) return <span className="text-gray-300">—</span>;
  const color = value >= 0 ? 'text-emerald-700' : 'text-red-600';
  return <span className={color}>{value >= 0 ? '+' : ''}{value.toFixed(1)}%</span>;
}

// Annualize a cumulative 3-year return percentage.
const annualize3Y = (v) => v == null ? null : ((Math.pow(1 + v / 100, 1 / 3) - 1) * 100);

const SCORE_LABEL = ['', '★', '★★', '★★★', '★★★★'];
const SCORE_COLOR = ['text-gray-300', 'text-amber-400', 'text-amber-500', 'text-emerald-600', 'text-emerald-700'];

function MetricCell({ value, threshold, format }) {
  const passes = value != null && value >= threshold;
  const color = value == null ? 'text-gray-400' : passes ? 'text-emerald-700 font-medium' : 'text-gray-700';
  return <span className={color}>{format(value)}</span>;
}

function HistoricalBadge({ metrics, nrr = null, label }) {
  const score = saulScore(metrics, nrr);
  const total = 3; // NRR excluded from historical (always current)
  const metricScore = Math.min(score, total);
  if (!metrics) return <span className="text-gray-200 text-xs">—</span>;
  const color = metricScore === total ? 'bg-emerald-100 text-emerald-700' : metricScore >= 2 ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500';
  return (
    <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${color}`} title={label}>
      {metricScore}/{total}
    </span>
  );
}

function ProgressBar({ step, pct: pctVal }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-gray-500">
        <span>{step}</span>
        <span>{Math.round(pctVal)}%</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-1.5">
        <div
          className="bg-emerald-500 h-1.5 rounded-full transition-all duration-300"
          style={{ width: `${pctVal}%` }}
        />
      </div>
    </div>
  );
}

export default function Screener() {
  const { holdings } = useHoldings();
  const ownedTickers = useMemo(() => [...new Set(holdings.map((h) => h.ticker))], [holdings]);
  const { results, isScanning, progress, error, isDisabled, hasRun, scan } = useScreener(ownedTickers);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Saul-Style Growth Screener</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            NASDAQ + NYSE Tech · Rev growth ≥20% · Gross margin ≥65% · Rule of 40 · NRR ≥110% · SEC filings
            {thresholdConfig.source !== 'manual' && (
              <span className="ml-2 text-xs bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded font-medium">
                optimizer · {thresholdConfig.updatedAt}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={scan}
          disabled={isDisabled || isScanning}
          className="ml-auto text-sm bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-200 disabled:text-gray-400 text-white rounded-lg px-4 py-2 font-medium transition-colors"
        >
          {isScanning ? 'Scanning…' : 'Scan Now'}
        </button>
      </div>

      {isDisabled && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Add <code className="bg-amber-100 px-1 rounded">VITE_FMP_API_KEY</code> to .env.local —
          free key at <strong>financialmodelingprep.com</strong>
        </div>
      )}

      {isScanning && <ProgressBar step={progress.step} pct={progress.pct} />}
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}

      {results.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3">
            <span className="font-semibold text-gray-900">{results.length} results</span>
            <span className="text-xs text-gray-400">sorted by Saul score then Rule of 40 · green = meets threshold</span>
            {!isScanning && progress.step.startsWith('Done') && (
              <span className="ml-auto text-xs text-emerald-600">{progress.step}</span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-left text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-3 py-2">Ticker</th>
                  <th className="px-3 py-2 max-w-40">Company</th>
                  <th className="px-3 py-2 text-right">Market Cap</th>
                  <th className="px-3 py-2 text-right">YTD</th>
                  <th className="px-3 py-2 text-right">1Y</th>
                  <th className="px-3 py-2 text-right" title="Annualized 3-year price return">3Y Avg</th>
                  <th className="px-3 py-2 text-right">Rev Growth YoY</th>
                  <th className="px-3 py-2 text-right">Rev Growth QoQ</th>
                  <th className="px-3 py-2 text-right">Gross Margin</th>
                  <th className="px-3 py-2 text-right">FCF Margin</th>
                  <th className="px-3 py-2 text-right">Rule of 40</th>
                  <th className="px-3 py-2 text-right">NRR</th>
                  <th className="px-3 py-2 text-center" title="Saul criteria met 6 months ago (excl. NRR)">6mo ago</th>
                  <th className="px-3 py-2 text-center" title="Saul criteria met 1 year ago (excl. NRR)">1yr ago</th>
                  <th className="px-3 py-2 text-center">Score</th>
                  <th className="px-3 py-2 w-8" />
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.symbol} className={`border-b border-gray-100 hover:bg-gray-50 ${r.isOwned ? 'bg-emerald-50/40' : ''}`}>
                    <td className="px-3 py-2.5">
                      <span className="font-mono font-semibold text-gray-900">{r.symbol}</span>
                      {r.isOwned && <span className="ml-1.5 text-xs bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full">owned</span>}
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 max-w-40 truncate text-xs">{r.companyName}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-gray-600 text-xs">
                      {r.marketCap ? `$${(r.marketCap / 1e9).toFixed(1)}B` : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-sm">
                      <ReturnCell value={r.priceReturn?.ytd ?? null} />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-sm">
                      <ReturnCell value={r.priceReturn?.oneYear ?? null} />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-sm">
                      <ReturnCell value={annualize3Y(r.priceReturn?.threeYear ?? null)} />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      <MetricCell value={r.metrics?.revenueGrowthYoY} threshold={SAUL_THRESHOLDS.revenueGrowthYoY} format={pct} />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-gray-500">
                      {pct(r.metrics?.revenueGrowthQoQ)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      <MetricCell value={r.metrics?.grossMargin} threshold={SAUL_THRESHOLDS.grossMargin} format={pct} />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-gray-600">
                      {pct(r.metrics?.fcfMargin)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      <MetricCell value={r.metrics?.ruleOf40 != null ? r.metrics.ruleOf40 / 100 : null} threshold={SAUL_THRESHOLDS.ruleOf40 / 100} format={(v) => num(v != null ? v * 100 : null)} />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {r.nrr != null
                        ? <span className={r.nrr >= SAUL_THRESHOLDS.nrr ? 'text-emerald-700 font-medium' : 'text-gray-700'}>{r.nrr}%</span>
                        : <span className="text-gray-300 text-xs">no filing</span>}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <HistoricalBadge metrics={r.metrics6mo} label="6 months ago" />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <HistoricalBadge metrics={r.metrics1yr} label="1 year ago" />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`text-sm font-bold ${SCORE_COLOR[r.saulScore]}`}>
                        {SCORE_LABEL[r.saulScore] || '—'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <a href={`https://finance.yahoo.com/quote/${r.symbol}`} target="_blank" rel="noopener noreferrer"
                        className="text-gray-300 hover:text-emerald-600 text-sm" title={`Open ${r.symbol} on Yahoo Finance`}>↗</a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!isScanning && results.length === 0 && !error && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
          {hasRun ? (
            <>
              <p className="text-gray-500 text-sm font-medium">No stocks met all thresholds in this scan.</p>
              <p className="text-gray-300 text-xs mt-1">{progress.step}</p>
            </>
          ) : (
            <>
              <p className="text-gray-400 text-sm">Hit <strong>Scan Now</strong> to screen NASDAQ + NYSE Tech for Saul-style growth stocks.</p>
              <p className="text-gray-300 text-xs mt-1">Takes ~60–90 seconds · Free FMP tier · SEC EDGAR for NRR</p>
            </>
          )}
        </div>
      )}

      <p className="text-xs text-gray-400">
        Metrics from FMP quarterly financials · NRR from SEC 10-Q/10-K via EDGAR ·
        ★★★★ = all 4 Saul criteria met · Green = meets threshold · "owned" = in your Holdings tab ·
        6mo/1yr ago = criteria met out of 3 (rev growth, gross margin, Rule of 40) at that point in time — higher = screener would have found it earlier
      </p>
    </div>
  );
}
