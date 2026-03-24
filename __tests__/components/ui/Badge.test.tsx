import React from 'react';
import { render } from '@testing-library/react-native';
import { Badge, StatusBadge, VerifiedBadge } from '@/components/ui/Badge';

describe('Badge', () => {
  it('renders the label', () => {
    const { getByText } = render(<Badge label="Custom" />);
    expect(getByText('Custom')).toBeTruthy();
  });
});

describe('StatusBadge', () => {
  const cases: Array<[import('@/types/bet').BetStatus, string]> = [
    ['won', 'Won'],
    ['lost', 'Lost'],
    ['pending', 'Pending'],
    ['push', 'Push'],
    ['void', 'Void'],
  ];

  test.each(cases)('renders "%s" status as "%s"', (status, label) => {
    const { getByText } = render(<StatusBadge status={status} />);
    expect(getByText(label)).toBeTruthy();
  });
});

describe('VerifiedBadge', () => {
  it('renders checkmark', () => {
    const { getByText } = render(<VerifiedBadge />);
    expect(getByText('✓')).toBeTruthy();
  });
});
