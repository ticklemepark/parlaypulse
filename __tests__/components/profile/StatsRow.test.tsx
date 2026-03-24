import React from 'react';
import { render } from '@testing-library/react-native';
import { StatsRow } from '@/components/profile/StatsRow';
import type { LeaderboardEntry } from '@/types/leaderboard';

const ENTRY: LeaderboardEntry = {
  user_id: 'u1',
  username: 'bettor',
  display_name: 'Bettor',
  avatar_url: null,
  is_verified: false,
  profit_24h: 10,  wins_24h: 1,  total_24h: 2,
  profit_7d: 120,  wins_7d: 8,   total_7d: 12,
  profit_30d: 400, wins_30d: 25, total_30d: 36,
  profit_all: 900, wins_all: 60, total_all: 82,
};

describe('StatsRow', () => {
  it('shows win rate for selected period', () => {
    // 8/12 = 67%
    const { getByText } = render(
      <StatsRow entry={ENTRY} period="7d" totalWagered={500} />
    );
    expect(getByText('67%')).toBeTruthy();
  });

  it('shows total bets for selected period', () => {
    const { getByText } = render(
      <StatsRow entry={ENTRY} period="7d" totalWagered={500} />
    );
    expect(getByText('12')).toBeTruthy();
  });

  it('shows ROI calculated from profit and wagered', () => {
    // profit_7d=120, wagered=500 → ROI = 24%
    const { getByText } = render(
      <StatsRow entry={ENTRY} period="7d" totalWagered={500} />
    );
    expect(getByText('+24.0%')).toBeTruthy();
  });

  it('shows negative ROI when profit is negative', () => {
    const { getByText } = render(
      <StatsRow entry={{ ...ENTRY, profit_7d: -50 }} period="7d" totalWagered={500} />
    );
    expect(getByText('-10.0%')).toBeTruthy();
  });

  it('shows wagered amount', () => {
    const { getByText } = render(
      <StatsRow entry={ENTRY} period="7d" totalWagered={500} />
    );
    expect(getByText('$500.00')).toBeTruthy();
  });

  it('switches to 30d stats when period=30d', () => {
    // 25/36 = 69%
    const { getByText } = render(
      <StatsRow entry={ENTRY} period="30d" totalWagered={1200} />
    );
    expect(getByText('69%')).toBeTruthy();
    expect(getByText('36')).toBeTruthy();
  });

  it('shows 0% win rate when no bets', () => {
    const { getByText } = render(
      <StatsRow
        entry={{ ...ENTRY, wins_7d: 0, total_7d: 0 }}
        period="7d"
        totalWagered={0}
      />
    );
    expect(getByText('0%')).toBeTruthy();
  });
});
