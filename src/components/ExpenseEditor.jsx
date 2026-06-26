import { formatCurrency } from '../utils/formatters.js';

const parseAge = (v) => (v === '' || v == null ? null : parseInt(v, 10) || null);
const parseYears = (v) => (v === '' || v == null ? null : parseInt(v, 10) || null);

function newExpense() {
  return { id: String(Date.now()), label: 'New expense', amount: 0, startAge: 50, endAge: null, repeatEvery: null, annualIncrease: 0.025 };
}

function Row({ expense, onChange, onDelete }) {
  const upd = (field, val) => onChange({ ...expense, [field]: val });
  return (
    <tr className="border-b border-gray-100 hover:bg-gray-50">
      <td className="px-3 py-2">
        <input
          className="w-full text-sm border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-emerald-400 rounded px-1"
          value={expense.label}
          onChange={(e) => upd('label', e.target.value)}
        />
      </td>
      <td className="px-3 py-2">
        <input
          type="number"
          min={0}
          step={100}
          className="w-28 text-sm text-right tabular-nums border border-gray-200 rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-emerald-400"
          value={expense.amount}
          onChange={(e) => upd('amount', parseFloat(e.target.value) || 0)}
        />
      </td>
      <td className="px-3 py-2">
        <input
          type="number"
          min={40}
          max={80}
          className="w-16 text-sm text-center tabular-nums border border-gray-200 rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-emerald-400"
          value={expense.startAge}
          onChange={(e) => upd('startAge', parseInt(e.target.value, 10) || 50)}
        />
      </td>
      <td className="px-3 py-2">
        <input
          type="number"
          min={40}
          max={100}
          placeholder="Ongoing"
          className="w-20 text-sm text-center tabular-nums border border-gray-200 rounded px-2 py-0.5 placeholder-gray-300 focus:outline-none focus:ring-1 focus:ring-emerald-400"
          value={expense.endAge ?? ''}
          onChange={(e) => upd('endAge', parseAge(e.target.value))}
        />
      </td>
      <td className="px-3 py-2">
        <input
          type="number"
          min={1}
          max={20}
          placeholder="Annual"
          className="w-20 text-sm text-center tabular-nums border border-gray-200 rounded px-2 py-0.5 placeholder-gray-300 focus:outline-none focus:ring-1 focus:ring-emerald-400"
          value={expense.repeatEvery ?? ''}
          onChange={(e) => upd('repeatEvery', parseYears(e.target.value))}
        />
      </td>
      <td className="px-3 py-2">
        <div className="relative w-20">
          <input
            type="number"
            min={0}
            max={20}
            step={0.1}
            className="w-full text-sm text-center tabular-nums border border-gray-200 rounded px-2 py-0.5 pr-6 focus:outline-none focus:ring-1 focus:ring-emerald-400"
            value={((expense.annualIncrease ?? 0.025) * 100).toFixed(1)}
            onChange={(e) => upd('annualIncrease', (parseFloat(e.target.value) || 0) / 100)}
          />
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">%</span>
        </div>
      </td>
      <td className="px-3 py-2 text-right">
        <button
          className="text-gray-300 hover:text-red-400 text-lg leading-none"
          onClick={() => onDelete(expense.id)}
          aria-label={`Delete ${expense.label}`}
        >
          ×
        </button>
      </td>
    </tr>
  );
}

/**
 * @param {{
 *   expenses: object[],
 *   onChange: (expenses: object[]) => void,
 * }} props
 */
export default function ExpenseEditor({ expenses, onChange }) {
  const update = (updated) => onChange(expenses.map((e) => (e.id === updated.id ? updated : e)));
  const remove = (id) => onChange(expenses.filter((e) => e.id !== id));
  const add = () => onChange([...expenses, newExpense()]);

  const totalAnnual = expenses.reduce((s, e) => {
    if (e.endAge !== null && e.endAge < e.startAge) return s;
    const isActive = e.repeatEvery == null;
    return s + (isActive ? e.amount : e.amount / e.repeatEvery);
  }, 0);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-900">Planned Expenses</h3>
          <p className="text-xs text-gray-400 mt-0.5">Avg annualised total: {formatCurrency(totalAnnual)}/yr</p>
        </div>
        <button
          onClick={add}
          className="text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-3 py-1.5 font-medium"
        >
          + Add expense
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-50 text-left border-b border-gray-200">
              <th className="px-3 py-2 font-semibold text-gray-600 text-sm">Expense</th>
              <th className="px-3 py-2 font-semibold text-gray-600 text-sm text-right">Annual Amount</th>
              <th className="px-3 py-2 font-semibold text-gray-600 text-sm text-center">Start Age</th>
              <th className="px-3 py-2 font-semibold text-gray-600 text-sm text-center">End Age</th>
              <th className="px-3 py-2 font-semibold text-gray-600 text-sm text-center">Every X yrs</th>
              <th className="px-3 py-2 font-semibold text-gray-600 text-sm text-center">YoY Increase</th>
              <th className="px-3 py-2 w-8" />
            </tr>
          </thead>
          <tbody>
            {expenses.map((exp) => (
              <Row key={exp.id} expense={exp} onChange={update} onDelete={remove} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
