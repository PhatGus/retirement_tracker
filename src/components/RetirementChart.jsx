import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  ReferenceLine, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { formatCurrency } from '../utils/formatters.js';
import { FULL_ACCESS_AGE } from '../utils/cashflow.js';

const fmt = (v) => {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}k`;
  return formatCurrency(v);
};

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-md p-3 text-xs space-y-1.5 min-w-44">
      <p className="font-semibold text-gray-800">Age {label} · {row?.year}</p>
      <div className="flex justify-between gap-4">
        <span className="text-gray-500">Total expenses</span>
        <span className="tabular-nums font-medium">{formatCurrency(row?.totalExpenses ?? 0)}</span>
      </div>
      {row?.ssIncome > 0 && (
        <div className="flex justify-between gap-4">
          <span className="text-emerald-600">Social Security</span>
          <span className="tabular-nums font-medium text-emerald-700">{formatCurrency(row.ssIncome)}</span>
        </div>
      )}
      <div className="flex justify-between gap-4">
        <span className="text-blue-600">From portfolio</span>
        <span className="tabular-nums font-medium">{formatCurrency(row?.portfolioDraw ?? 0)}</span>
      </div>
      {row?.ssIncome > 0 && (
        <div className="pt-1 border-t border-gray-100 text-emerald-700 font-semibold">
          SS covers {((row.ssIncome / row.totalExpenses) * 100).toFixed(0)}% of expenses
        </div>
      )}
    </div>
  );
}

/**
 * Full retirement projection (retirementAge–85).
 * Stacked bars show how expenses are funded: SS income vs. portfolio draw.
 * Portfolio draw = expenses − SS income; shrinks when SS begins.
 *
 * @param {{ rows: object[], retirementAge: number, ssStartAge?: number }} props
 */
export default function RetirementChart({ rows, retirementAge, ssStartAge = 70 }) {
  if (!rows.length) return null;
  const hasSSIncome = rows.some((r) => r.ssIncome > 0);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
      <div className="mb-4">
        <h3 className="font-semibold text-gray-900">Full Retirement Projection · Ages {retirementAge}–85</h3>
        <p className="text-xs text-gray-400 mt-0.5">
          Annual expense funding: portfolio draw (blue){hasSSIncome ? ' + Social Security (green)' : ''}.
          {hasSSIncome ? ` SS at ${ssStartAge} reduces portfolio draw permanently.` : ' Add SS income in Scenario Controls above.'}
        </p>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={rows} margin={{ top: 4, right: 16, bottom: 4, left: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />

          <ReferenceLine
            x={FULL_ACCESS_AGE}
            stroke="#9ca3af"
            strokeDasharray="4 4"
            label={{ value: 'Full access', position: 'insideTopLeft', fontSize: 10, fill: '#6b7280' }}
          />
          {hasSSIncome && (
            <ReferenceLine
              x={ssStartAge}
              stroke="#10b981"
              strokeDasharray="4 4"
              label={{ value: 'SS begins', position: 'insideTopRight', fontSize: 10, fill: '#059669' }}
            />
          )}

          <XAxis dataKey="age" tick={{ fontSize: 11 }} interval={4} />
          <YAxis tickFormatter={fmt} tick={{ fontSize: 11 }} width={60} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />

          <Bar dataKey="portfolioDraw" name="Portfolio draw" stackId="a" fill="#3b82f6" opacity={0.85} radius={[0, 0, 0, 0]} />
          {hasSSIncome && (
            <Bar dataKey="ssIncome" name="Social Security" stackId="a" fill="#10b981" opacity={0.9} radius={[2, 2, 0, 0]} />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
