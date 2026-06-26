import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Overview from '../../components/Overview.jsx';
import { TOTAL_PORTFOLIO, ACCOUNTS, OWNER_PROFILE } from '../../data/accounts.js';
import { calculateWithdrawal, projectMilestonesWithSplit } from '../../utils/finance.js';
import { sumExpensesAtAge } from '../../utils/cashflow.js';
import { DEFAULT_EXPENSES } from '../../data/expenses.js';
import { formatCurrency, formatPercent } from '../../utils/formatters.js';
import { GlobalPlanProvider } from '../../store/GlobalPlanContext.jsx';

// Calculate projected accessible balance from seed data at age 50
const BIRTH_YEAR = new Date(OWNER_PROFILE.dob).getFullYear();
const CURRENT_YEAR = new Date().getFullYear();
const YEARS_TO_50 = Math.max(1, BIRTH_YEAR + 50 - CURRENT_YEAR);
const projections = projectMilestonesWithSplit(ACCOUNTS, 4161.6, [YEARS_TO_50]);
const PROJECTED_ACCESSIBLE_AT_50 = projections[0].accessible;
const PROJECTED_LOCKED_AT_50 = projections[0].locked;

// Dynamic accessible target based on first year expenses
const FIRST_YEAR_EXPENSES = sumExpensesAtAge(DEFAULT_EXPENSES, 50);
const ACCESSIBLE_TARGET = FIRST_YEAR_EXPENSES * 25;

// Test wrapper with GlobalPlanProvider
function renderWithProvider(ui) {
  return render(<GlobalPlanProvider>{ui}</GlobalPlanProvider>);
}

describe('Overview', () => {
  it('renders the total portfolio value', () => {
    renderWithProvider(<Overview totalValue={TOTAL_PORTFOLIO} />);
    expect(screen.getByTestId('total-value')).toHaveTextContent(
      formatCurrency(TOTAL_PORTFOLIO)
    );
  });

  it('renders $0.00 when no totalValue prop is provided', () => {
    renderWithProvider(<Overview />);
    expect(screen.getByTestId('total-value')).toHaveTextContent('$0.00');
  });

  it('progress bar aria-valuenow reflects correct percentage of accessible target', () => {
    renderWithProvider(<Overview
      totalValue={TOTAL_PORTFOLIO}
      projectedAccessibleAtRetirement={PROJECTED_ACCESSIBLE_AT_50}
      projectedLockedAtRetirement={PROJECTED_LOCKED_AT_50}
      accessibleTarget={ACCESSIBLE_TARGET}
    />);
    const bar = screen.getByRole('progressbar');
    const pct = Math.round((PROJECTED_ACCESSIBLE_AT_50 / ACCESSIBLE_TARGET) * 100);
    expect(bar).toHaveAttribute('aria-valuenow', String(Math.min(pct, 100)));
  });

  it('progress bar is capped at 100 when accessible balance exceeds target', () => {
    renderWithProvider(<Overview
      totalValue={20_000_000}
      projectedAccessibleAtRetirement={10_000_000}
      projectedLockedAtRetirement={10_000_000}
      accessibleTarget={ACCESSIBLE_TARGET}
    />);
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '100');
  });

  it('displays the correct 4% withdrawal amount from projected accessible balance at age 50', () => {
    renderWithProvider(<Overview
      totalValue={TOTAL_PORTFOLIO}
      projectedAccessibleAtRetirement={PROJECTED_ACCESSIBLE_AT_50}
      projectedLockedAtRetirement={PROJECTED_LOCKED_AT_50}
      projectedAtRetirement={PROJECTED_ACCESSIBLE_AT_50 + PROJECTED_LOCKED_AT_50}
      accessibleTarget={ACCESSIBLE_TARGET}
    />);
    // For age 50 (early retirement), withdrawal is based on accessible balance only
    const expectedWithdrawal = calculateWithdrawal(PROJECTED_ACCESSIBLE_AT_50);
    expect(screen.getByTestId('stat-withdrawal')).toHaveTextContent(
      formatCurrency(expectedWithdrawal)
    );
  });

  it('displays years to retirement stat', () => {
    renderWithProvider(<Overview totalValue={TOTAL_PORTFOLIO} />);
    const stat = screen.getByTestId('stat-years');
    expect(stat).toBeInTheDocument();
    // In 2026, years remaining = 2039 - 2026 = 13
    expect(stat).toHaveTextContent('13');
  });

  it('displays monthly contribution stat', () => {
    renderWithProvider(<Overview totalValue={TOTAL_PORTFOLIO} />);
    // Monthly contribution now comes from global plan (default is $0 monthly + $40K bonus / 12)
    expect(screen.getByTestId('stat-contribution')).toBeInTheDocument();
  });

  it('shows the 45-year SWR horizon caveat', () => {
    renderWithProvider(<Overview totalValue={TOTAL_PORTFOLIO} />);
    expect(screen.getByRole('note', { name: /SWR horizon caveat/i })).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('45-year horizon');
  });

  it('shows the accessible target in the progress label', () => {
    renderWithProvider(<Overview
      totalValue={TOTAL_PORTFOLIO}
      projectedAccessibleAtRetirement={PROJECTED_ACCESSIBLE_AT_50}
      projectedLockedAtRetirement={PROJECTED_LOCKED_AT_50}
      accessibleTarget={ACCESSIBLE_TARGET}
    />);
    expect(screen.getByText(/Projected accessible vs\. target \(age 50\)/)).toBeInTheDocument();
  });

  it('shows progress percentage text matching the bar aria label', () => {
    renderWithProvider(<Overview
      totalValue={TOTAL_PORTFOLIO}
      projectedAccessibleAtRetirement={PROJECTED_ACCESSIBLE_AT_50}
      projectedLockedAtRetirement={PROJECTED_LOCKED_AT_50}
      accessibleTarget={ACCESSIBLE_TARGET}
    />);
    const pctText = screen.getByTestId('progress-pct');
    const expectedPct = PROJECTED_ACCESSIBLE_AT_50 / ACCESSIBLE_TARGET;
    expect(pctText).toHaveTextContent(formatPercent(expectedPct));
  });
});
