import { OWNER_PROFILE } from '../data/accounts.js';
import { formatCurrency } from '../utils/formatters.js';

const BIRTH_YEAR = new Date(OWNER_PROFILE.dob).getFullYear();
const MIN_RETIREMENT_AGE = 45;
const MAX_RETIREMENT_AGE = 65;
const SWR_OPTIONS = [0.03, 0.035, 0.04, 0.045, 0.05];
const DEFAULT_SWR = 0.04;

/**
 * Scenario controls for retirement planning.
 *
 * NOTE: Monthly contribution is now controlled by Spending Freedom tab and
 * stored in global plan. This component only handles retirement age, withdrawal
 * rate, and Social Security estimates.
 *
 * @param {{
 *   scenario: {
 *     retirementAge: number,
 *     withdrawalRate: number,
 *     scottSS: number,
 *     jenSS: number,
 *   },
 *   onChange: function
 * }} props
 */
export default function ScenarioControls({ scenario, onChange }) {
  const { retirementAge, withdrawalRate = DEFAULT_SWR, scottSS = 0, jenSS = 0 } = scenario;
  const retirementYear = BIRTH_YEAR + retirementAge;
  const yearsAway = retirementYear - new Date().getFullYear();

  const isDefault =
    retirementAge === OWNER_PROFILE.retirementAge &&
    withdrawalRate === DEFAULT_SWR &&
    scottSS === 0 &&
    jenSS === 0;

  const upd = (field, val) => onChange({ ...scenario, [field]: val });

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">What-If Scenario</h3>
        {!isDefault && (
          <button
            className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2"
            onClick={() => onChange({
              retirementAge: OWNER_PROFILE.retirementAge,
              withdrawalRate: DEFAULT_SWR,
              scottSS: 0,
              jenSS: 0,
            })}
          >
            Reset to defaults
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Retirement Age
            <span className="ml-2 font-bold text-gray-900">
              {retirementAge}
              <span className="font-normal text-gray-500 ml-1">({retirementYear} · {yearsAway} yrs away)</span>
            </span>
          </label>
          <input
            type="range"
            min={MIN_RETIREMENT_AGE}
            max={MAX_RETIREMENT_AGE}
            value={retirementAge}
            onChange={(e) => upd('retirementAge', Number(e.target.value))}
            className="w-full accent-emerald-600"
            aria-label="Retirement age"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Age {MIN_RETIREMENT_AGE}</span>
            <span>Age {MAX_RETIREMENT_AGE}</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Withdrawal Rate
            <span className="ml-2 font-bold text-gray-900">{(withdrawalRate * 100).toFixed(1)}%</span>
          </label>
          <div className="flex gap-1.5 flex-wrap">
            {SWR_OPTIONS.map((r) => (
              <button
                key={r}
                onClick={() => upd('withdrawalRate', r)}
                className={`px-2.5 py-1 text-xs rounded-lg font-medium border transition-colors ${
                  withdrawalRate === r
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-gray-600 border-gray-300 hover:border-emerald-400'
                }`}
                aria-label={`Set withdrawal rate to ${(r * 100).toFixed(1)}%`}
              >
                {(r * 100).toFixed(1)}%
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-1.5">4% = Trinity Study standard</p>
        </div>
      </div>

      <div className="border-t border-gray-100 pt-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Social Security at 70 · <span className="font-normal normal-case">Enter estimated annual benefit (FRA × 1.24 for delayed claiming)</span>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { key: 'scottSS', label: "Scott's SS at 70", value: scottSS },
            { key: 'jenSS', label: "Jen's SS at 70", value: jenSS },
          ].map(({ key, label, value }) => (
            <div key={key} className="flex items-center gap-2">
              <span className="text-sm text-gray-600 w-36 shrink-0">{label}</span>
              <span className="text-gray-400 text-sm">$</span>
              <input
                type="number"
                min={0}
                max={200000}
                step={1000}
                value={value}
                onChange={(e) => upd(key, Math.max(0, Number(e.target.value)))}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-400"
                aria-label={label}
              />
              <span className="text-gray-500 text-sm shrink-0">/yr</span>
            </div>
          ))}
        </div>
        {(scottSS > 0 || jenSS > 0) && (
          <p className="text-xs text-emerald-700 mt-2">
            Combined {formatCurrency(scottSS + jenSS)}/yr starting age 70 · reduces portfolio draw by that amount annually
          </p>
        )}
      </div>
    </div>
  );
}
