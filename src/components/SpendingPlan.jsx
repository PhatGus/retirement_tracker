import { RETIREMENT_MILESTONES } from '../data/accounts.js';
import { formatCurrency } from '../utils/formatters.js';
import { calculateWithdrawal } from '../utils/finance.js';

/** Withdrawal capacity at retirement — 4% of the projected $4.65M portfolio. */
const PROJECTED_VALUE_AT_50 = RETIREMENT_MILESTONES.find((m) => m.age === 50)?.projectedValue ?? 0;
const ANNUAL_WITHDRAWAL_CAPACITY = calculateWithdrawal(PROJECTED_VALUE_AT_50);

function GapCell({ gap }) {
  const isDeficit = gap < 0;
  return (
    <td
      className={`px-4 py-3 text-right tabular-nums font-semibold ${
        isDeficit ? 'text-red-600' : 'text-emerald-600'
      }`}
    >
      <span aria-hidden="true">{isDeficit ? '▼ ' : '▲ '}</span>
      {formatCurrency(Math.abs(gap))}
      <span className="sr-only">{isDeficit ? 'deficit' : 'surplus'}</span>
    </td>
  );
}

/**
 * @param {{ spendingPlan: Array<{age:number,year:number,annualSpend:number,notes:string}> }} props
 */
export default function SpendingPlan({ spendingPlan = [] }) {
  const deficitCount = spendingPlan.filter(
    (r) => calculateWithdrawal(PROJECTED_VALUE_AT_50) < r.annualSpend
  ).length;

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-50 text-left border-b border-gray-200">
              <th className="px-4 py-3 font-semibold text-gray-700">Age</th>
              <th className="px-4 py-3 font-semibold text-gray-700">Year</th>
              <th className="px-4 py-3 font-semibold text-gray-700 text-right">Annual Spend</th>
              <th className="px-4 py-3 font-semibold text-gray-700 text-right">
                4% Withdrawal Capacity
              </th>
              <th className="px-4 py-3 font-semibold text-gray-700 text-right">Gap</th>
              <th className="px-4 py-3 font-semibold text-gray-700">Notes</th>
            </tr>
          </thead>
          <tbody>
            {spendingPlan.map((row) => {
              const gap = ANNUAL_WITHDRAWAL_CAPACITY - row.annualSpend;
              const isDeficit = gap < 0;
              return (
                <tr
                  key={row.year}
                  className={`border-b border-gray-100 transition-colors ${
                    isDeficit ? 'bg-red-50 hover:bg-red-100' : 'bg-emerald-50 hover:bg-emerald-100'
                  }`}
                >
                  <td className="px-4 py-3 font-medium text-gray-900">{row.age}</td>
                  <td className="px-4 py-3 text-gray-600">{row.year}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(row.annualSpend)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-600">
                    {formatCurrency(ANNUAL_WITHDRAWAL_CAPACITY)}
                  </td>
                  <GapCell gap={gap} />
                  <td className="px-4 py-3 text-gray-500 text-xs">{row.notes}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-gray-50 border-t-2 border-gray-300">
              <td className="px-4 py-3 text-xs text-gray-500" colSpan={6}>
                4% withdrawal capacity based on projected $
                {PROJECTED_VALUE_AT_50.toLocaleString('en-US', { maximumFractionDigits: 0 })} at age 50.
                {deficitCount > 0 && (
                  <span className="ml-2 text-amber-700 font-medium">
                    {deficitCount} deficit year{deficitCount !== 1 ? 's' : ''} — cover from
                    brokerage principal, then Roth contribution basis, then 72(t) SEPP.
                  </span>
                )}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
