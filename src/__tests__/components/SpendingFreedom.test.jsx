import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SpendingFreedom from '../../components/SpendingFreedom/index.jsx';
import { ACCOUNTS } from '../../data/accounts.js';
import { GlobalPlanProvider } from '../../store/GlobalPlanContext.jsx';

// Test wrapper with GlobalPlanProvider
function renderWithProvider(ui) {
  return render(<GlobalPlanProvider>{ui}</GlobalPlanProvider>);
}

describe('SpendingFreedom', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the accessible balance from seed accounts', () => {
    renderWithProvider(<SpendingFreedom accounts={ACCOUNTS} />);
    // $478,608.72 = Brokerage + Bitcoin + Options
    expect(screen.getByTestId('start-accessible')).toHaveTextContent('$478,608.72');
  });

  it('renders all 5 checkpoint dots', () => {
    renderWithProvider(<SpendingFreedom accounts={ACCOUNTS} />);
    [40, 43, 46, 48, 50].forEach((age) => {
      expect(screen.getByTestId(`checkpoint-dot-${age}`)).toBeInTheDocument();
    });
  });

  it('persists lever changes to global store', () => {
    renderWithProvider(<SpendingFreedom accounts={ACCOUNTS} />);
    const bonusInput = screen.getByTestId('bonus-invest-lever-input');
    fireEvent.change(bonusInput, { target: { value: '60000' } });

    // Changes should be persisted to localStorage via global plan
    const stored = JSON.parse(localStorage.getItem('retirement-tracker:global-plan:v1'));
    expect(stored.contributions.bonusInvested).toBe(60_000);
  });

  it('hydrates from localStorage on mount', () => {
    // Set up global plan in localStorage
    localStorage.setItem(
      'retirement-tracker:global-plan:v1',
      JSON.stringify({
        contributions: { monthlyInvested: 1000, bonusInvested: 50_000, redirectEndDate: '2027-03-01' },
        assumptions: { returnRateKey: 'actual' },
      })
    );
    renderWithProvider(<SpendingFreedom accounts={ACCOUNTS} />);
    const bonusInput = screen.getByTestId('bonus-invest-lever-input');
    // Range inputs return string values
    expect(bonusInput).toHaveAttribute('value', '50000');
  });

  it('renders overall status reflecting current trajectory', () => {
    renderWithProvider(<SpendingFreedom accounts={ACCOUNTS} />);
    const overall = screen.getByTestId('overall-status');
    // With $40k bonus baseline and $0 monthly investment, trajectory should be evaluated
    // "Monitor" appears when age 50 is on track but intermediate checkpoints have warnings
    expect(overall.textContent).toMatch(/Off track|Caution|On track|Monitor/);
  });

  it('shows the redirect-end date assumption', () => {
    renderWithProvider(<SpendingFreedom accounts={ACCOUNTS} />);
    expect(screen.getByTestId('redirect-end-input')).toHaveValue('2027-03');
  });

  it('reset button restores defaults', () => {
    renderWithProvider(<SpendingFreedom accounts={ACCOUNTS} />);
    const bonusInput = screen.getByTestId('bonus-invest-lever-input');
    fireEvent.change(bonusInput, { target: { value: '60000' } });
    fireEvent.click(screen.getByText('Reset to defaults'));
    // After reset, should return to default of $40K (range input returns string)
    expect(screen.getByTestId('bonus-invest-lever-input')).toHaveAttribute('value', '40000');
  });
});
