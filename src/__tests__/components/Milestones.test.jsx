import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import Milestones from '../../components/Milestones.jsx';
import { RETIREMENT_MILESTONES } from '../../data/accounts.js';
import { formatCurrency } from '../../utils/formatters.js';

describe('Milestones', () => {
  it('renders all three milestone cards', () => {
    render(<Milestones milestones={RETIREMENT_MILESTONES} />);
    expect(screen.getByTestId('milestone-45')).toBeInTheDocument();
    expect(screen.getByTestId('milestone-50')).toBeInTheDocument();
    expect(screen.getByTestId('milestone-60')).toBeInTheDocument();
  });

  it('renders projected value for each milestone', () => {
    render(<Milestones milestones={RETIREMENT_MILESTONES} />);
    RETIREMENT_MILESTONES.forEach((m) => {
      const card = screen.getByTestId(`milestone-${m.age}`);
      expect(card).toHaveTextContent(formatCurrency(m.projectedValue));
    });
  });

  it('shows the Target badge on the age-50 card only', () => {
    render(<Milestones milestones={RETIREMENT_MILESTONES} />);
    const card50 = screen.getByTestId('milestone-50');
    expect(within(card50).getByText('Target')).toBeInTheDocument();
    expect(screen.queryAllByText('Target')).toHaveLength(1);
  });

  it('shows the spending gap warning on the age-50 card', () => {
    render(<Milestones milestones={RETIREMENT_MILESTONES} />);
    // 4% of $4.65M = $186,040; year-1 spend = $212,280 → deficit
    expect(screen.getByTestId('retirement-gap')).toBeInTheDocument();
    expect(screen.getByTestId('retirement-gap')).toHaveTextContent('Gap');
  });

  it('gap on the age-50 card is approximately $26,240 (4% SWR vs year-1 spend)', () => {
    render(<Milestones milestones={RETIREMENT_MILESTONES} />);
    const gap = screen.getByTestId('retirement-gap');
    // $212,280.76 - $186,040.52 = $26,240.24
    expect(gap).toHaveTextContent('$26,240');
  });

  it('shows the correct 4% SWR withdrawal for the age-50 milestone', () => {
    render(<Milestones milestones={RETIREMENT_MILESTONES} />);
    const card50 = screen.getByTestId('milestone-50');
    // 4% of $4,651,012.93 ≈ $186,040
    expect(card50).toHaveTextContent('$186,040');
  });

  it('shows years-away text for each milestone', () => {
    render(<Milestones milestones={RETIREMENT_MILESTONES} />);
    // In 2026: 45→8 yrs, 50→13 yrs, 60→23 yrs
    expect(screen.getByText('8 years away')).toBeInTheDocument();
    expect(screen.getByText('13 years away')).toBeInTheDocument();
    expect(screen.getByText('23 years away')).toBeInTheDocument();
  });

  it('age-60 card mentions full penalty-free account access', () => {
    render(<Milestones milestones={RETIREMENT_MILESTONES} />);
    const card60 = screen.getByTestId('milestone-60');
    expect(card60).toHaveTextContent(/penalty-free/i);
  });

  it('handles empty milestones array gracefully', () => {
    render(<Milestones milestones={[]} />);
    expect(screen.queryByTestId('milestone-50')).not.toBeInTheDocument();
  });

  it('handles undefined milestones prop gracefully', () => {
    render(<Milestones />);
    expect(screen.queryByTestId('milestone-50')).not.toBeInTheDocument();
  });
});
