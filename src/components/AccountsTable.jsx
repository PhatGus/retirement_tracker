import { formatCurrency, formatPercent } from '../utils/formatters.js';
import { getAccountAccessTier, groupAccountsByTax, yearsToRetirement } from '../utils/finance.js';
import { OWNER_PROFILE } from '../data/accounts.js';

const BIRTH_YEAR = new Date(OWNER_PROFILE.dob).getFullYear();

const TIER_STYLES = {
  free:       { badge: 'bg-emerald-100 text-emerald-800', label: 'Anytime' },
  partial:    { badge: 'bg-amber-100 text-amber-800',     label: 'Partial' },
  restricted: { badge: 'bg-red-100 text-red-800',         label: 'Restricted' },
};

const GROUP_ACCENT = {
  'tax-free':     'bg-emerald-50 border-emerald-200',
  'tax-deferred': 'bg-amber-50 border-amber-200',
  taxable:        'bg-blue-50 border-blue-200',
};

function AccessBadge({ tier }) {
  const { badge, label } = TIER_STYLES[tier];
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${badge}`}>{label}</span>
  );
}

function PenaltyNote({ account }) {
  const tier = getAccountAccessTier(account.type);
  if (tier === 'free') return <span className="text-gray-500">{account.accessRule}</span>;
  if (tier === 'partial') return <span className="text-amber-700 text-xs leading-tight">{account.accessRule}</span>;
  return (
    <span className="text-red-700 text-xs leading-tight">
      {account.accessRule}<span className="ml-1 text-red-500">(10% penalty + income tax)</span>
    </span>
  );
}

function GroupHeader({ group, retirementAge, retirementYear }) {
  return (
    <div className={`px-4 py-3 border-b border-gray-200 rounded-t-xl ${GROUP_ACCENT[group.key]}`}>
      <div className="flex flex-wrap items-start justify-between gap-y-2">
        <div className="max-w-sm">
          <p className="font-bold text-gray-900">
            {group.label} <span className="font-normal text-gray-500 text-sm">{group.subtitle}</span>
          </p>
          <p className="text-xs text-gray-500 mt-0.5">{group.description}</p>
        </div>
        <div className="flex flex-wrap gap-5 text-sm shrink-0">
          <div className="text-right">
            <p className="text-xs text-gray-500">Current</p>
            <p className="font-semibold tabular-nums">{formatCurrency(group.totalValue)}</p>
            <p className="text-xs text-gray-400">{formatPercent(group.pctOfPortfolio)} of portfolio</p>
          </div>
          {group.monthlyContribution > 0 && (
            <div className="text-right">
              <p className="text-xs text-gray-500">Monthly</p>
              <p className="font-semibold tabular-nums">{formatCurrency(group.monthlyContribution)}/mo</p>
            </div>
          )}
          <div className="text-right">
            <p className="text-xs text-gray-500">Avg return</p>
            <p className="font-semibold tabular-nums">{formatPercent(group.weightedReturnRate)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">At {retirementAge} ({retirementYear})</p>
            <p className="font-bold text-blue-700 tabular-nums">{formatCurrency(group.projectedValue)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function AccountRow({ account }) {
  const tier = getAccountAccessTier(account.type);
  return (
    <tr className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
      <td className="px-4 py-3">
        <span className="font-medium text-gray-900">{account.name}</span>
        <span className="ml-2 text-xs text-gray-400">{account.type}</span>
      </td>
      <td className="px-4 py-3 text-gray-600">{account.owner}</td>
      <td className="px-4 py-3 text-gray-600 text-xs">{account.brokerage}</td>
      <td className="px-4 py-3 text-right tabular-nums font-medium">{formatCurrency(account.value)}</td>
      <td className="px-4 py-3 text-right tabular-nums text-gray-600">
        {account.returnRate != null ? formatPercent(account.returnRate) : '—'}
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-col gap-1">
          <AccessBadge tier={tier} />
          <PenaltyNote account={account} />
        </div>
      </td>
    </tr>
  );
}

export default function AccountsTable({ accounts = [], retirementAge, monthlyContribution, bonusProjectionParams }) {
  const effectiveAge = retirementAge ?? OWNER_PROFILE.retirementAge;
  const retirementYear = BIRTH_YEAR + effectiveAge;
  const years = yearsToRetirement(BIRTH_YEAR, effectiveAge);
  const groups = groupAccountsByTax(accounts, years, monthlyContribution, bonusProjectionParams);
  const total = accounts.reduce((s, a) => s + a.value, 0);
  const totalProjected = groups.reduce((s, g) => s + g.projectedValue, 0);

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <div key={group.key} className="rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <GroupHeader group={group} retirementAge={effectiveAge} retirementYear={retirementYear} />
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-50 text-left border-b border-gray-200">
                <th className="px-4 py-2 font-semibold text-gray-700">Account</th>
                <th className="px-4 py-2 font-semibold text-gray-700">Owner</th>
                <th className="px-4 py-2 font-semibold text-gray-700">Brokerage</th>
                <th className="px-4 py-2 font-semibold text-gray-700 text-right">Value</th>
                <th className="px-4 py-2 font-semibold text-gray-700 text-right">Return</th>
                <th className="px-4 py-2 font-semibold text-gray-700">Access</th>
              </tr>
            </thead>
            <tbody>
              {group.accounts.map((a) => <AccountRow key={a.id} account={a} />)}
            </tbody>
          </table>
        </div>
      ))}

      <div className="rounded-xl border border-gray-300 bg-gray-50 px-4 py-3 flex flex-wrap justify-between items-center gap-4">
        <div>
          <p className="text-xs text-gray-500">Portfolio Total</p>
          <p className="font-bold text-gray-900 tabular-nums text-lg">{formatCurrency(total)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">Projected at {effectiveAge} ({retirementYear})</p>
          <p className="font-bold text-blue-700 tabular-nums text-lg">{formatCurrency(totalProjected)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-gray-500 px-1">
        <span className="flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400" />Anytime — no restrictions
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-full bg-amber-400" />Partial — contributions or medical free; earnings/general restricted
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-2 h-2 rounded-full bg-red-400" />Restricted — 10% penalty before 59.5 (SEPP exception available)
        </span>
      </div>
    </div>
  );
}
