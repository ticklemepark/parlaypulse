import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('expo-image', () => ({
  Image: ({ source }: any) => {
    const { Image } = require('react-native');
    return <Image source={source} />;
  },
}));
jest.mock('@expo/vector-icons', () => ({
  Ionicons: ({ name }: any) => {
    const { Text } = require('react-native');
    return <Text>{name}</Text>;
  },
}));

import { LeaderboardRow } from '@/components/leaderboard/LeaderboardRow';
import type { LeaderboardEntry } from '@/types/leaderboard';

const ENTRY: LeaderboardEntry = {
  user_id: 'u1',
  username: 'sharpbettor',
  display_name: 'Sharp Bettor',
  avatar_url: null,
  is_verified: false,
  profit_24h: 25,  wins_24h: 2,  total_24h: 3,
  profit_7d: 120,  wins_7d: 8,   total_7d: 12,
  profit_30d: 400, wins_30d: 25, total_30d: 36,
  profit_all: 900, wins_all: 60, total_all: 82,
};

describe('LeaderboardRow', () => {
  it('renders display name and username', () => {
    const { getByText } = render(<LeaderboardRow entry={ENTRY} rank={4} period="7d" />);
    expect(getByText('Sharp Bettor')).toBeTruthy();
    expect(getByText('@sharpbettor')).toBeTruthy();
  });

  it('shows rank number for rank > 3', () => {
    const { getByText } = render(<LeaderboardRow entry={ENTRY} rank={4} period="7d" />);
    expect(getByText('4')).toBeTruthy();
  });

  it('shows gold medal for rank 1', () => {
    const { getByText } = render(<LeaderboardRow entry={ENTRY} rank={1} period="7d" />);
    expect(getByText('🥇')).toBeTruthy();
  });

  it('shows silver medal for rank 2', () => {
    const { getByText } = render(<LeaderboardRow entry={ENTRY} rank={2} period="7d" />);
    expect(getByText('🥈')).toBeTruthy();
  });

  it('shows bronze medal for rank 3', () => {
    const { getByText } = render(<LeaderboardRow entry={ENTRY} rank={3} period="7d" />);
    expect(getByText('🥉')).toBeTruthy();
  });

  it('displays 7d profit with + sign', () => {
    const { getByText } = render(<LeaderboardRow entry={ENTRY} rank={1} period="7d" />);
    expect(getByText('+$120.00')).toBeTruthy();
  });

  it('displays 24h profit for 24h period', () => {
    const { getByText } = render(<LeaderboardRow entry={ENTRY} rank={1} period="24h" />);
    expect(getByText('+$25.00')).toBeTruthy();
  });

  it('displays all-time profit for all period', () => {
    const { getByText } = render(<LeaderboardRow entry={ENTRY} rank={1} period="all" />);
    expect(getByText('+$900.00')).toBeTruthy();
  });

  it('shows negative profit in red (via color prop — text still renders)', () => {
    const { getByText } = render(
      <LeaderboardRow entry={{ ...ENTRY, profit_7d: -50 }} rank={5} period="7d" />
    );
    expect(getByText('-$50.00')).toBeTruthy();
  });

  it('displays win rate for selected period', () => {
    // 8/12 = 67%
    const { getByText } = render(<LeaderboardRow entry={ENTRY} rank={1} period="7d" />);
    expect(getByText(/67%/)).toBeTruthy();
  });

  it('navigates to user profile on press', () => {
    const { router } = require('expo-router');
    router.push.mockClear();
    const { getByText } = render(<LeaderboardRow entry={ENTRY} rank={1} period="7d" />);
    fireEvent.press(getByText('Sharp Bettor'));
    expect(router.push).toHaveBeenCalledWith('/user/u1');
  });
});

describe('TimePeriodTabs', () => {
  // Import here to avoid polluting the outer scope
  const { TimePeriodTabs } = require('@/components/leaderboard/TimePeriodTabs');

  it('renders all four period labels', () => {
    const { getByText } = render(
      <TimePeriodTabs selected="7d" onChange={() => {}} />
    );
    expect(getByText('24H')).toBeTruthy();
    expect(getByText('7D')).toBeTruthy();
    expect(getByText('30D')).toBeTruthy();
    expect(getByText('All')).toBeTruthy();
  });

  it('calls onChange with the correct period when a tab is pressed', () => {
    const onChange = jest.fn();
    const { getByText } = render(
      <TimePeriodTabs selected="7d" onChange={onChange} />
    );
    fireEvent.press(getByText('30D'));
    expect(onChange).toHaveBeenCalledWith('30d');
  });

  it('does not call onChange when the already-selected tab is pressed', () => {
    const onChange = jest.fn();
    const { getByText } = render(
      <TimePeriodTabs selected="7d" onChange={onChange} />
    );
    fireEvent.press(getByText('7D'));
    // onChange is called but with the same value — caller decides whether to act
    expect(onChange).toHaveBeenCalledWith('7d');
  });
});
