/**
 * Shows what contribution assumptions are driving projections across the app.
 * Links to Spending Freedom tab where these values can be edited.
 */

import { formatCurrency } from '../utils/formatters.js';

/**
 * @param {{
 *   monthlyInvested: number,
 *   bonusInvested: number,
 *   returnRateLabel?: string,
 *   redirectEndDate?: string,
 *   onEditClick: () => void,
 * }} props
 */
export default function AssumptionIndicator({
  monthlyInvested,
  bonusInvested,
  returnRateLabel,
  redirectEndDate,
  onEditClick,
}) {
  const annualFromMonthly = monthlyInvested * 12;
  const totalAnnual = annualFromMonthly + bonusInvested;

  return (
    <div className="text-xs text-gray-400 flex items-center gap-2 flex-wrap">
      <span>
        <strong className="text-gray-600">Projected using:</strong>{' '}
        {formatCurrency(totalAnnual)}/yr
        {' '}({formatCurrency(bonusInvested)} bonus + {formatCurrency(annualFromMonthly)} monthly)
        {returnRateLabel && ` · ${returnRateLabel} return`}
        {redirectEndDate && ` · redirect ends ${new Date(redirectEndDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`}
      </span>
      <button
        onClick={onEditClick}
        className="text-emerald-600 hover:text-emerald-800 underline underline-offset-2 font-medium"
      >
        Edit in Spending Freedom →
      </button>
    </div>
  );
}
