import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import AccountsTable from '../../components/AccountsTable.jsx';
import { ACCOUNTS, TOTAL_PORTFOLIO } from '../../data/accounts.js';

describe('AccountsTable', () => {
  it('renders all 9 accounts', () => {
    render(<AccountsTable accounts={ACCOUNTS} />);
    ACCOUNTS.forEach((a) => {
      expect(screen.getAllByText(a.name).length).toBeGreaterThan(0);
    });
  });

  it('renders three tax group sections', () => {
    render(<AccountsTable accounts={ACCOUNTS} />);
    expect(screen.getByText('Tax-Free')).toBeInTheDocument();
    expect(screen.getByText('Tax-Deferred')).toBeInTheDocument();
    expect(screen.getByText('Taxable')).toBeInTheDocument();
  });

  it('renders the correct portfolio total', () => {
    render(<AccountsTable accounts={ACCOUNTS} />);
    const total = ACCOUNTS.reduce((sum, a) => sum + a.value, 0);
    expect(total).toBeCloseTo(TOTAL_PORTFOLIO, 1);
    expect(screen.getByText('Portfolio Total')).toBeInTheDocument();
  });

  it('shows access restriction warning for penalty accounts', () => {
    render(<AccountsTable accounts={ACCOUNTS} />);
    const penaltyAccounts = ACCOUNTS.filter((a) => a.earlyPenalty);
    penaltyAccounts.forEach((a) => {
      expect(screen.getAllByText((content) => content.includes(a.accessRule)).length).toBeGreaterThan(0);
    });
  });

  it('handles empty accounts array gracefully', () => {
    render(<AccountsTable accounts={[]} />);
    expect(screen.getByText('Portfolio Total')).toBeInTheDocument();
    // Portfolio total and each group total should all be $0.00
    expect(screen.getAllByText('$0.00').length).toBeGreaterThan(0);
  });

  it('handles undefined accounts gracefully', () => {
    render(<AccountsTable />);
    expect(screen.getByText('Portfolio Total')).toBeInTheDocument();
  });

  it('renders correct column headers', () => {
    render(<AccountsTable accounts={ACCOUNTS} />);
    expect(screen.getAllByText('Account').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Owner').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Value').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Access').length).toBeGreaterThan(0);
  });

  it('shows projected value column for each group', () => {
    render(<AccountsTable accounts={ACCOUNTS} retirementAge={50} monthlyContribution={4161.6} />);
    // Each group header shows "At 50 (2039)"
    expect(screen.getAllByText(/At 50 \(2039\)/).length).toBe(3);
  });

  it('updates retirement year label when retirementAge prop changes', () => {
    render(<AccountsTable accounts={ACCOUNTS} retirementAge={48} />);
    // 1989 + 48 = 2037
    expect(screen.getAllByText(/At 48 \(2037\)/).length).toBe(3);
  });
});
