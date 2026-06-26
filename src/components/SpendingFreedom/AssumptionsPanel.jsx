/**
 * V3 AssumptionsPanel: Global plan integration.
 *
 * Reads redirectEndDate and returnRateKey from globalPlan.
 * Writes to onAssumptionChange (live updates to global store).
 *
 * @param {{
 *   globalPlan: { contributions: { redirectEndDate: string }, assumptions: { returnRateKey: string } },
 *   returnRateOptions: Record<string, {key: string, label: string, value: number}>,
 *   onAssumptionChange: (updates: object) => void,
 * }} props
 */
export default function AssumptionsPanel({ globalPlan, returnRateOptions, onAssumptionChange }) {
  const { redirectEndDate } = globalPlan.contributions;
  const { returnRateKey } = globalPlan.assumptions;

  // <input type="month"> uses YYYY-MM; the stored field is YYYY-MM-DD.
  const redirectMonth = redirectEndDate?.slice(0, 7) ?? '';

  return (
    <section
      aria-label="Assumptions"
      className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-5"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Assumptions</h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Expected return</label>
          <div className="flex gap-1.5 flex-wrap">
            {Object.values(returnRateOptions).map((opt) => (
              <button
                key={opt.key}
                onClick={() => onAssumptionChange({ returnRateKey: opt.key })}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium border transition-colors ${
                  returnRateKey === opt.key
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-gray-600 border-gray-300 hover:border-emerald-400'
                }`}
                aria-pressed={returnRateKey === opt.key}
                data-testid={`return-rate-${opt.key}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Actual rate is weighted average from accessible accounts. 15% / 12% for scenario testing.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Paycheck redirect ends
          </label>
          <input
            type="month"
            value={redirectMonth}
            onChange={(e) =>
              onAssumptionChange({
                redirectEndDate: e.target.value ? `${e.target.value}-01` : ''
              })
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
            aria-label="Redirect end date"
            data-testid="redirect-end-input"
          />
          <p className="text-xs text-gray-400 mt-1.5">
            Salary → investments resumes after this date (FJ40 + bathroom redirect period).
          </p>
        </div>
      </div>
    </section>
  );
}
