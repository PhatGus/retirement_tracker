/**
 * Line chart showing spending capacity vs planned spend over retirement timeline.
 * Green line = capacity (4% of spendable portfolio)
 * Orange line = planned spend
 * Shaded area = green when surplus, red when deficit
 * Age 60 = vertical line marking account unlock
 */

import { LineChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { formatCurrency } from '../../utils/formatters.js';

const FULL_ACCESS_AGE = 60;

/**
 * @param {{
 *   projection: Array<{
 *     age: number,
 *     year: number,
 *     accessible: number,
 *     restricted: number,
 *     total: number,
 *     ceiling: number,
 *     plannedSpend: number,
 *     upside: number,
 *   }>,
 * }} props
 */
export default function SpendingCapacityChart({ projection }) {
  // Transform data for Recharts
  const chartData = projection.map(p => {
    const spendablePortfolio = p.age >= FULL_ACCESS_AGE ? p.total : p.accessible;
    const surplus = p.upside > 0 ? p.upside : 0;
    const deficit = p.upside < 0 ? Math.abs(p.upside) : 0;

    return {
      age: p.age,
      year: p.year,
      spendablePortfolio,
      capacity: p.ceiling,
      planned: p.plannedSpend,
      surplus,
      deficit,
    };
  });

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Spending Capacity vs Planned Spend</h3>

      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />

          <XAxis
            dataKey="age"
            stroke="#6b7280"
            tick={{ fontSize: 12 }}
            label={{ value: 'Age', position: 'insideBottom', offset: -5, style: { fontSize: 12, fill: '#6b7280' } }}
          />

          <YAxis
            stroke="#6b7280"
            tick={{ fontSize: 12 }}
            tickFormatter={(value) => formatCurrency(value, { compact: true })}
            label={{ value: 'Annual Amount', angle: -90, position: 'insideLeft', style: { fontSize: 12, fill: '#6b7280' } }}
          />

          <Tooltip content={<CustomTooltip />} />

          {/* Vertical line at age 60 */}
          <ReferenceLine
            x={FULL_ACCESS_AGE}
            stroke="#9ca3af"
            strokeDasharray="5 5"
            label={{
              value: 'Accounts unlock',
              position: 'top',
              fill: '#6b7280',
              fontSize: 11,
            }}
          />

          {/* Shaded surplus area (green) */}
          <Area
            type="monotone"
            dataKey="surplus"
            stackId="1"
            stroke="none"
            fill="#10b981"
            fillOpacity={0.2}
          />

          {/* Shaded deficit area (red) */}
          <Area
            type="monotone"
            dataKey="deficit"
            stackId="2"
            stroke="none"
            fill="#ef4444"
            fillOpacity={0.2}
          />

          {/* Spending capacity line (green) */}
          <Line
            type="monotone"
            dataKey="capacity"
            stroke="#10b981"
            strokeWidth={2}
            dot={false}
            name="Spending Capacity"
          />

          {/* Planned spend line (orange) */}
          <Line
            type="monotone"
            dataKey="planned"
            stroke="#f97316"
            strokeWidth={2}
            dot={false}
            name="Planned Spend"
          />
        </LineChart>
      </ResponsiveContainer>

      <div className="mt-4 flex items-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-0.5 bg-emerald-500" />
          <span className="text-gray-600">Spending Capacity (4% of portfolio)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-0.5 bg-orange-500" />
          <span className="text-gray-600">Planned Spend</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-emerald-100 border border-emerald-500" />
          <span className="text-gray-600">Surplus</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-100 border border-red-500" />
          <span className="text-gray-600">Deficit</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Custom tooltip component for chart hover.
 */
function CustomTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;

  const data = payload[0].payload;
  const surplus = data.capacity - data.planned;

  return (
    <div className="bg-white border border-gray-300 rounded-lg shadow-lg p-3 text-sm">
      <div className="font-semibold text-gray-900 mb-2">
        Age {data.age} · {data.year}
      </div>
      <div className="border-t border-gray-200 pt-2 space-y-1">
        <div className="flex justify-between gap-8">
          <span className="text-gray-600">Spending capacity</span>
          <span className="font-medium text-gray-900">{formatCurrency(data.capacity, { compact: true })}</span>
        </div>
        <div className="flex justify-between gap-8">
          <span className="text-gray-600">Planned spend</span>
          <span className="font-medium text-gray-900">{formatCurrency(data.planned, { compact: true })}</span>
        </div>
        <div className="flex justify-between gap-8">
          <span className="text-gray-600">{surplus >= 0 ? 'Surplus' : 'Deficit'}</span>
          <span className={`font-semibold ${surplus >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
            {surplus >= 0 ? '+' : ''}{formatCurrency(surplus, { compact: true })}
          </span>
        </div>
      </div>
      <div className="border-t border-gray-200 mt-2 pt-2">
        <div className="flex justify-between gap-8">
          <span className="text-gray-600">Spendable portfolio</span>
          <span className="font-medium text-gray-900">{formatCurrency(data.spendablePortfolio, { compact: true })}</span>
        </div>
      </div>
    </div>
  );
}
