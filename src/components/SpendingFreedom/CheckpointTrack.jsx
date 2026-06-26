import { formatCurrencyCompact, formatPercent } from '../../utils/formatters.js';

const DOT_COLORS = {
  green: 'bg-emerald-500 border-emerald-600',
  yellow: 'bg-amber-400 border-amber-500',
  red: 'bg-rose-500 border-rose-600',
};

const TEXT_COLORS = {
  green: 'text-emerald-700',
  yellow: 'text-amber-700',
  red: 'text-rose-700',
};

/**
 * Horizontal timeline showing all checkpoints (ages 40/43/46/48/50)
 * each colored by trajectory status.
 *
 * @param {{
 *   checkpoints: Array<{age: number, target: number, projected: number, ratio: number, status: 'green'|'yellow'|'red'}>,
 *   asOfAge: number,
 * }} props
 */
export default function CheckpointTrack({ checkpoints, asOfAge }) {
  return (
    <section aria-label="Checkpoint track" className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Checkpoint Track</h3>
        <span className="text-xs text-gray-500">Age {asOfAge} today</span>
      </div>

      <div className="relative pt-6 pb-2">
        <div className="absolute left-0 right-0 top-[36px] h-0.5 bg-gray-200" />
        <div className="grid" style={{ gridTemplateColumns: `repeat(${checkpoints.length}, 1fr)` }}>
          {checkpoints.map((cp) => (
            <CheckpointMarker key={cp.age} cp={cp} />
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${checkpoints.length}, 1fr)` }}>
        {checkpoints.map((cp) => (
          <div key={cp.age} className="text-center">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Age {cp.age}</p>
            <p className="text-sm font-bold text-gray-900 tabular-nums mt-0.5">
              {formatCurrencyCompact(cp.projected)}
            </p>
            <p className={`text-xs ${TEXT_COLORS[cp.status]} tabular-nums`}>
              {formatPercent(cp.ratio)} of {formatCurrencyCompact(cp.target)}
            </p>
          </div>
        ))}
      </div>

      <Legend />
    </section>
  );
}

function CheckpointMarker({ cp }) {
  const color = DOT_COLORS[cp.status] ?? DOT_COLORS.green;
  return (
    <div className="flex flex-col items-center">
      <span className="text-xs text-gray-400 mb-1">Age {cp.age}</span>
      <span
        className={`w-5 h-5 rounded-full border-2 ${color} shadow-sm`}
        role="img"
        aria-label={`Age ${cp.age} status: ${cp.status}`}
        data-testid={`checkpoint-dot-${cp.age}`}
      />
    </div>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-5 pt-4 border-t border-gray-100 text-xs text-gray-500">
      <LegendItem color="bg-emerald-500" label="≥ target" />
      <LegendItem color="bg-amber-400" label="within 10% below" />
      <LegendItem color="bg-rose-500" label="more than 10% below" />
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`w-2.5 h-2.5 rounded-full ${color}`} />
      {label}
    </span>
  );
}
