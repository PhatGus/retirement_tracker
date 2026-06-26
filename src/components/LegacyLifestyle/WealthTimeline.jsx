import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { formatCurrency, formatCurrencyCompact } from '../../utils/formatters.js';
import { FULL_ACCESS_AGE } from '../../utils/cashflow.js';

const fmt = (v) => {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}k`;
  return formatCurrency(v);
};

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-md p-3 text-xs space-y-1.5 min-w-48">
      <p className="font-semibold text-gray-800">
        Age {label} · {row?.year}
      </p>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex justify-between gap-4">
          <span style={{ color: p.color }}>{p.name}</span>
          <span className="tabular-nums font-medium">{formatCurrency(p.value)}</span>
        </div>
      ))}
      {row && (
        <div className="pt-1 border-t border-gray-100">
          <div className="flex justify-between gap-4">
            <span className="text-gray-600">Annual surplus</span>
            <span className="tabular-nums font-semibold text-emerald-600">
              {formatCurrency(row.surplus)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Wealth timeline chart showing portfolio growth from retirement to age 90,
 * net of annual expenses.
 *
 * @param {{
 *   projection: Array<{age: number, year: number, total: number, totalExpenses: number, surplus: number}>,
 * }} props
 */
export default function WealthTimeline({ projection }) {
  if (!projection || projection.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <p className="text-sm text-gray-500">No projection data available</p>
      </div>
    );
  }

  // Prepare chart data - sample every 5 years for cleaner display
  const chartData = projection.filter((row) => row.age % 5 === 0);

  // Prepare table data - specific milestone ages
  const tableAges = [60, 65, 70, 75, 80, 85, 90];
  const tableData = tableAges.map((age) => {
    const row = projection.find((p) => p.age === age);
    return {
      age,
      portfolioValue: row?.total ?? 0,
      annualSurplus: row?.surplus ?? 0,
      cumulativeGiveable: row?.cumulativeSurplus ?? 0,
    };
  });

  const maxPortfolio = Math.max(...projection.map((p) => p.total));
  const finalAge = projection[projection.length - 1]?.age ?? 90;
  const finalPortfolio = projection[projection.length - 1]?.total ?? 0;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="mb-4">
        <h3 className="font-semibold text-gray-900">Family Wealth Timeline</h3>
        <p className="text-xs text-gray-500 mt-1">
          Total portfolio value from retirement to age {finalAge}, net of annual spending
        </p>
      </div>

      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={chartData} margin={{ top: 4, right: 16, bottom: 4, left: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
          <XAxis dataKey="age" tick={{ fontSize: 11 }} label={{ value: 'Age', position: 'insideBottom', offset: -5, fontSize: 11 }} />
          <YAxis tickFormatter={fmt} tick={{ fontSize: 11 }} width={70} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />

          {/* Reference line at age 60 (full access) */}
          <ReferenceLine
            x={FULL_ACCESS_AGE}
            stroke="#6366f1"
            strokeDasharray="3 3"
            label={{ value: 'Full Access', position: 'top', fontSize: 10, fill: '#6366f1' }}
          />

          {/* Annual expenses baseline */}
          <Line
            dataKey="totalExpenses"
            name="Annual expenses"
            type="monotone"
            stroke="#f59e0b"
            strokeWidth={2}
            dot={false}
          />

          {/* Portfolio value */}
          <Area
            dataKey="total"
            name="Total portfolio"
            type="monotone"
            fill="#10b981"
            fillOpacity={0.2}
            stroke="#10b981"
            strokeWidth={2}
          />
        </ComposedChart>
      </ResponsiveContainer>

      <div className="mt-4 text-xs text-gray-500">
        <p>
          <strong>Peak portfolio:</strong> {formatCurrency(maxPortfolio)} ·{' '}
          <strong>At age {finalAge}:</strong> {formatCurrency(finalPortfolio)}
        </p>
        <p className="mt-1">
          Accessible and locked accounts project separately until age {FULL_ACCESS_AGE}, then merge into a single pool.
        </p>
      </div>

      {/* Wealth milestones table */}
      <div className="mt-6">
        <h4 className="text-sm font-semibold text-gray-900 mb-3">Wealth Milestones</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-3 py-2 text-left font-medium text-gray-700">Age</th>
                <th className="px-3 py-2 text-right font-medium text-gray-700">Portfolio Value</th>
                <th className="px-3 py-2 text-right font-medium text-gray-700">Annual Surplus</th>
                <th className="px-3 py-2 text-right font-medium text-gray-700">Cumulative Giveable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tableData.map((row) => (
                <tr key={row.age} className="hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium text-gray-900">{row.age}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-gray-900">
                    {formatCurrencyCompact(row.portfolioValue)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-emerald-600 font-medium">
                    {formatCurrencyCompact(row.annualSurplus)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-blue-600">
                    {formatCurrencyCompact(row.cumulativeGiveable)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-gray-400">
          <strong>Annual surplus</strong> = portfolio income (4% SWR) + Social Security - annual expenses.
          <strong> Cumulative giveable</strong> = total surplus accumulated over time, available for giving or legacy.
        </p>
      </div>
    </div>
  );
}
