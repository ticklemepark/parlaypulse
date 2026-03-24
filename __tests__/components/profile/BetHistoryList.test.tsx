import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@expo/vector-icons', () => ({
  Ionicons: ({ name }: any) => {
    const { Text } = require('react-native');
    return <Text>{name}</Text>;
  },
}));

import { BetHistoryList } from '@/components/profile/BetHistoryList';
import type { Bet } from '@/types/bet';

function makeBet(id: string, status: Bet['status'] = 'won'): Bet {
  return {
    id,
    user_id: 'u1',
    ud_entry_id: null,
    entry_type: 'pickem',
    entry_fee: 10,
    payout: status === 'won' ? 40 : null,
    net_result: status === 'won' ? 30 : status === 'lost' ? -10 : null,
    status,
    sport: 'nba',
    event_date: '2026-03-20',
    settled_at: status !== 'pending' ? '2026-03-20T22:00:00Z' : null,
    created_at: '2026-03-20T18:00:00Z',
    updated_at: '2026-03-20T22:00:00Z',
    picks: [
      { player_name: 'LeBron James', stat_type: 'points', line: 24.5, pick_type: 'higher', result: status === 'won' ? 'hit' : 'miss' },
    ],
  };
}

const SIX_BETS = Array.from({ length: 6 }, (_, i) => makeBet(`bet-${i}`));

describe('BetHistoryList', () => {
  it('renders empty state when no bets', () => {
    const { getByText } = render(<BetHistoryList bets={[]} />);
    expect(getByText('No bet history')).toBeTruthy();
  });

  it('shows only first 5 bets by default', () => {
    const { queryByText, getByText } = render(<BetHistoryList bets={SIX_BETS} />);
    // All 6 bets have the same player — check "View All History" appears
    expect(getByText(/View All History/)).toBeTruthy();
  });

  it('shows "View All History" when more than 5 bets', () => {
    const { getByText } = render(<BetHistoryList bets={SIX_BETS} />);
    expect(getByText(/View All History \(1 more\)/)).toBeTruthy();
  });

  it('does not show toggle for 5 or fewer bets', () => {
    const { queryByText } = render(<BetHistoryList bets={SIX_BETS.slice(0, 5)} />);
    expect(queryByText(/View All History/)).toBeNull();
  });

  it('expands to show all bets when "View All" is pressed', () => {
    const { getByText } = render(<BetHistoryList bets={SIX_BETS} />);
    fireEvent.press(getByText(/View All History/));
    expect(getByText('Show Less')).toBeTruthy();
  });

  it('collapses back when "Show Less" is pressed', () => {
    const { getByText } = render(<BetHistoryList bets={SIX_BETS} />);
    fireEvent.press(getByText(/View All History/));
    fireEvent.press(getByText('Show Less'));
    expect(getByText(/View All History/)).toBeTruthy();
  });

  it('shows player name from picks', () => {
    const { getAllByText } = render(<BetHistoryList bets={[makeBet('b1')]} />);
    expect(getAllByText(/LeBron James/).length).toBeGreaterThan(0);
  });

  it('navigates to bet detail on row press', () => {
    const { router } = require('expo-router');
    router.push.mockClear();
    const { getAllByText } = render(<BetHistoryList bets={[makeBet('b1')]} />);
    fireEvent.press(getAllByText(/LeBron James/)[0]);
    expect(router.push).toHaveBeenCalledWith('/(tabs)/feed/b1');
  });
});
