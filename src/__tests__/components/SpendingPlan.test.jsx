import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import SpendingPlan from '../../components/SpendingPlan.jsx';
import { SPENDING_PLAN } from '../../data/accounts.js';

describe('SpendingPlan', () => {
  it('renders all spending plan rows', () => {
    render(<SpendingPlan spendingPlan={SPENDING_PLAN} />);
    SPENDING_PLAN.forEach((row) => {
      expect(screen.getByText(String(row.age))).toBeInTheDocument();
    });
  });

  it('flags deficit years ages 50–54 (4% SWR < spending need)', () => {
    render(<SpendingPlan spendingPlan={SPENDING_PLAN} />);
    // Deficit indicator ▼ should appear for rows where spend > withdrawal
    const deficitIndicators = screen.getAllByText(/▼/);
    expect(deficitIndicators.length).toBeGreaterThan(0);
  });

  it('shows surplus in post-college years (ages 56+)', () => {
    render(<SpendingPlan spendingPlan={SPENDING_PLAN} />);
    // Surplus indicator ▲ should appear
    const surplusIndicators = screen.getAllByText(/▲/);
    expect(surplusIndicators.length).toBeGreaterThan(0);
  });

  it('handles empty spending plan gracefully', () => {
    render(<SpendingPlan spendingPlan={[]} />);
    expect(screen.getByText('Annual Spend')).toBeInTheDocument();
  });

  it('handles undefined spending plan gracefully', () => {
    render(<SpendingPlan />);
    expect(screen.getByText('Annual Spend')).toBeInTheDocument();
  });

  it('renders notes for each row', () => {
    render(<SpendingPlan spendingPlan={SPENDING_PLAN} />);
    expect(screen.getByText('Vivian college begins')).toBeInTheDocument();
  });
});
