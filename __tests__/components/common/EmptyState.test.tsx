import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { EmptyState } from '@/components/common/EmptyState';

// Button uses no native modules — no mocks needed
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

describe('EmptyState', () => {
  it('renders title', () => {
    const { getByText } = render(<EmptyState title="Nothing here" />);
    expect(getByText('Nothing here')).toBeTruthy();
  });

  it('renders icon when provided', () => {
    const { getByText } = render(<EmptyState icon="🏀" title="No bets" />);
    expect(getByText('🏀')).toBeTruthy();
  });

  it('renders subtitle when provided', () => {
    const { getByText } = render(
      <EmptyState title="No bets" subtitle="Start adding some picks" />
    );
    expect(getByText('Start adding some picks')).toBeTruthy();
  });

  it('does not render subtitle when omitted', () => {
    const { queryByText } = render(<EmptyState title="No bets" />);
    expect(queryByText('Start adding some picks')).toBeNull();
  });

  it('renders action button and calls onPress', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <EmptyState
        title="No bets"
        action={{ label: 'Add a bet', onPress }}
      />
    );
    fireEvent.press(getByText('Add a bet'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not render action button when omitted', () => {
    const { queryByText } = render(<EmptyState title="No bets" />);
    expect(queryByText('Add a bet')).toBeNull();
  });
});
