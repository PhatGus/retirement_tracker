import { formatCurrency, formatCurrencyCompact, formatPercent } from '../../utils/formatters.js';

const STATUS_COLORS = {
  green: { stroke: '#059669', fill: '#10b981', label: 'On track', text: 'text-emerald-700' },
  yellow: { stroke: '#d97706', fill: '#f59e0b', label: 'Caution', text: 'text-amber-700' },
  red: { stroke: '#dc2626', fill: '#ef4444', label: 'Off track', text: 'text-rose-700' },
};

/**
 * Semi-circular gauge showing projected balance vs target at the next checkpoint.
 * Needle angle is driven by projected/target ratio, clamped to [0, 1.2] for display.
 *
 * @param {{
 *   checkpoint: { age: number, target: number, projected: number, ratio: number, status: 'green'|'yellow'|'red' } | null,
 *   asOfAge: number,
 *   noCheckpointMessage?: string,
 * }} props
 */
export default function SafetyGauge({ checkpoint, asOfAge, noCheckpointMessage = 'All checkpoints passed — coast mode.' }) {
  if (!checkpoint) {
    return (
      <section aria-label="Safety gauge" className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-semibold text-gray-900 mb-2">Safety Gauge</h3>
        <p className="text-sm text-gray-500">{noCheckpointMessage}</p>
      </section>
    );
  }

  const { age, target, projected, ratio, status } = checkpoint;
  const colors = STATUS_COLORS[status] ?? STATUS_COLORS.green;
  const yearsAway = age - asOfAge;
  // Clamp the needle into the visible band [0.5, 1.2] for display, but keep
  // the underlying ratio (and any text labels) honest.
  const displayRatio = Math.max(0.5, Math.min(1.2, ratio));
  const angle = -90 + ((displayRatio - 0.5) / (1.2 - 0.5)) * 180;
  const delta = projected - target;

  return (
    <section aria-label="Safety gauge" className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center justify-between mb-1">
        <h3 className="font-semibold text-gray-900">Safety Gauge</h3>
        <span className={`text-xs font-semibold uppercase tracking-wide ${colors.text}`} data-testid="gauge-status">
          {colors.label}
        </span>
      </div>
      <p className="text-xs text-gray-500 mb-3">
        Next checkpoint: <span className="font-medium text-gray-700">age {age}</span>
        {yearsAway > 0 && <span className="text-gray-400"> · ~{yearsAway} yrs out</span>}
      </p>

      <div className="flex justify-center">
        <GaugeArc angle={angle} stroke={colors.stroke} fill={colors.fill} />
      </div>

      <div className="grid grid-cols-3 gap-3 mt-4 text-center">
        <Stat label="Projected" value={formatCurrencyCompact(projected)} testId="gauge-projected" />
        <Stat label="Target" value={formatCurrencyCompact(target)} testId="gauge-target" />
        <Stat
          label="Δ vs target"
          value={`${delta >= 0 ? '+' : '−'}${formatCurrencyCompact(Math.abs(delta))}`}
          testId="gauge-delta"
          accent={delta >= 0 ? 'positive' : 'negative'}
        />
      </div>

      <p className="text-xs text-gray-500 mt-3 text-center">
        At your current lever settings, you'll arrive at <span className="font-medium tabular-nums">{formatCurrency(projected)}</span>
        {' '}— that's <span className="font-medium">{formatPercent(ratio)}</span> of the age-{age} target.
      </p>
    </section>
  );
}

function GaugeArc({ angle, stroke }) {
  // Semi-circle from (10, 100) to (190, 100), radius 90.
  // Color bands: red 0–60°, yellow 60–108°, green 108–180° (in screen-space).
  // Mapping: ratio 0.5→180° red, 0.9→yellow, 1.0→green start, 1.2→0° far green.
  // Path commands describe the 180° outer arc, with three colored sub-arcs.

  const arcSegment = (startAngleDeg, endAngleDeg, color) => {
    const rad = (a) => (a * Math.PI) / 180;
    const sx = 100 + 90 * Math.cos(rad(180 - startAngleDeg));
    const sy = 100 - 90 * Math.sin(rad(180 - startAngleDeg));
    const ex = 100 + 90 * Math.cos(rad(180 - endAngleDeg));
    const ey = 100 - 90 * Math.sin(rad(180 - endAngleDeg));
    const large = endAngleDeg - startAngleDeg > 180 ? 1 : 0;
    return (
      <path
        d={`M ${sx} ${sy} A 90 90 0 ${large} 1 ${ex} ${ey}`}
        fill="none"
        stroke={color}
        strokeWidth={18}
        strokeLinecap="butt"
      />
    );
  };

  // 0° = left end (red), 180° = right end (green)
  // Red: 0–72° (ratio 0.5–0.8); Yellow: 72–120° (0.8–1.0); Green: 120–180° (1.0–1.2)
  return (
    <svg viewBox="0 0 200 120" width="240" height="144" role="img" aria-label="Safety gauge dial">
      {arcSegment(0, 72, '#fecaca')}
      {arcSegment(72, 120, '#fde68a')}
      {arcSegment(120, 180, '#bbf7d0')}
      {/* Needle */}
      <g transform={`rotate(${angle} 100 100)`}>
        <line x1={100} y1={100} x2={100} y2={22} stroke={stroke} strokeWidth={3} strokeLinecap="round" />
        <circle cx={100} cy={100} r={6} fill={stroke} />
      </g>
    </svg>
  );
}

function Stat({ label, value, testId, accent }) {
  const color = accent === 'positive' ? 'text-emerald-700' : accent === 'negative' ? 'text-rose-700' : 'text-gray-900';
  return (
    <div data-testid={testId}>
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
      <p className={`text-base font-bold mt-0.5 tabular-nums ${color}`}>{value}</p>
    </div>
  );
}
