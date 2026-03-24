import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));

jest.mock('expo-image', () => ({
  Image: ({ source }: any) => {
    const { Image } = require('react-native');
    return <Image source={source} />;
  },
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: ({ name, testID }: any) => {
    const { Text } = require('react-native');
    return <Text testID={testID ?? `icon-${name}`}>{name}</Text>;
  },
}));

jest.mock('@/hooks/useBets', () => ({
  useToggleLike: () => ({ mutate: jest.fn() }),
}));

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ isAuthenticated: true, userId: 'me' }),
}));

import { BetCard } from '@/components/feed/BetCard';
import type { BetWithProfile } from '@/types/bet';

const BASE_BET: BetWithProfile = {
  id: 'bet-1',
  user_id: 'user-1',
  ud_entry_id: null,
  entry_type: 'pickem',
  entry_fee: 10,
  payout: 40,
  net_result: 30,
  status: 'won',
  sport: 'nba',
  event_date: '2026-03-20',
  settled_at: '2026-03-20T22:00:00Z',
  created_at: '2026-03-20T18:00:00Z',
  updated_at: '2026-03-20T22:00:00Z',
  picks: [
    { player_name: 'LeBron James', stat_type: 'points', line: 24.5, pick_type: 'higher', result: 'hit' },
    { player_name: 'Anthony Davis', stat_type: 'rebounds', line: 11.5, pick_type: 'lower', result: 'hit' },
  ],
  profiles: {
    id: 'user-1',
    username: 'sharpbettor',
    display_name: 'Sharp Bettor',
    avatar_url: null,
    is_verified: false,
  },
  like_count: 7,
  comment_count: 2,
  is_liked_by_me: false,
};

describe('BetCard', () => {
  it('renders the user display name', () => {
    const { getByText } = render(<BetCard bet={BASE_BET} />);
    expect(getByText('Sharp Bettor')).toBeTruthy();
  });

  it('renders the username', () => {
    const { getByText } = render(<BetCard bet={BASE_BET} />);
    expect(getByText(/@sharpbettor/)).toBeTruthy();
  });

  it('renders sport emoji', () => {
    const { getByText } = render(<BetCard bet={BASE_BET} />);
    expect(getByText('🏀')).toBeTruthy();
  });

  it('renders all picks within MAX_PICKS_SHOWN', () => {
    const { getByText } = render(<BetCard bet={BASE_BET} />);
    expect(getByText('LeBron James')).toBeTruthy();
    expect(getByText('Anthony Davis')).toBeTruthy();
  });

  it('shows "+N more picks" when there are more than 4 picks', () => {
    const manyPicks = Array.from({ length: 6 }, (_, i) => ({
      player_name: `Player ${i}`,
      stat_type: 'points',
      line: 20,
      pick_type: 'higher' as const,
      result: null,
    }));
    const { getByText } = render(<BetCard bet={{ ...BASE_BET, picks: manyPicks }} />);
    expect(getByText('+2 more picks')).toBeTruthy();
  });

  it('shows net result for settled bets', () => {
    const { getByText } = render(<BetCard bet={BASE_BET} />);
    // formatCurrency(30, true) → "+$30.00"
    expect(getByText('+$30.00')).toBeTruthy();
  });

  it('shows entry fee for pending bets', () => {
    const { getByText } = render(
      <BetCard bet={{ ...BASE_BET, status: 'pending', net_result: null, payout: null, settled_at: null }} />
    );
    expect(getByText(/\$10\.00/)).toBeTruthy();
  });

  it('shows like count', () => {
    const { getByText } = render(<BetCard bet={BASE_BET} />);
    expect(getByText('7')).toBeTruthy();
  });

  it('navigates to bet detail on card press', () => {
    const { router } = require('expo-router');
    const { getByText } = render(<BetCard bet={BASE_BET} />);
    fireEvent.press(getByText('Sharp Bettor'));
    expect(router.push).toHaveBeenCalledWith('/(tabs)/feed/bet-1');
  });

  it('navigates to user profile on avatar press', () => {
    const { router } = require('expo-router');
    router.push.mockClear();
    // Avatar wraps in a TouchableOpacity — find by the initials text 'SB'
    const { getByText } = render(<BetCard bet={BASE_BET} />);
    fireEvent.press(getByText('SB'));
    expect(router.push).toHaveBeenCalledWith('/user/user-1');
  });
});
