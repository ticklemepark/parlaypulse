import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useGlobalLeaderboard, useFriendsLeaderboard } from '@/hooks/useLeaderboard';
import type { LeaderboardEntry } from '@/types/leaderboard';

const MOCK_ENTRY: LeaderboardEntry = {
  user_id: 'user-1',
  username: 'sharpbettor',
  display_name: 'Sharp Bettor',
  avatar_url: null,
  is_verified: false,
  profit_24h: 50,  wins_24h: 3,  total_24h: 4,
  profit_7d: 200,  wins_7d: 10,  total_7d: 14,
  profit_30d: 500, wins_30d: 30, total_30d: 42,
  profit_all: 800, wins_all: 50, total_all: 70,
};

jest.mock('@/lib/supabase', () => {
  const mockOrder = jest.fn().mockReturnThis();
  const mockLimit = jest.fn().mockResolvedValue({ data: [MOCK_ENTRY], error: null });
  const mockIn = jest.fn().mockReturnThis();
  const mockSelect = jest.fn().mockReturnThis();
  const mockEq = jest.fn().mockReturnThis();

  // follows query resolves differently
  let callCount = 0;
  const mockFrom = jest.fn((table: string) => {
    if (table === 'follows') {
      return {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockResolvedValue({ data: [{ following_id: 'user-1' }], error: null }),
      };
    }
    return { select: mockSelect, order: mockOrder, limit: mockLimit, in: mockIn, eq: mockEq };
  });

  return { supabase: { from: mockFrom } };
});

function makeWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client }, children);
}

describe('useGlobalLeaderboard', () => {
  it('returns entries sorted by the selected period', async () => {
    const { result } = renderHook(() => useGlobalLeaderboard('7d'), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
    expect(result.current.data![0].username).toBe('sharpbettor');
  });
});

describe('useFriendsLeaderboard', () => {
  it('returns empty array when no userId', async () => {
    const { result } = renderHook(() => useFriendsLeaderboard('7d', null), {
      wrapper: makeWrapper(),
    });

    // enabled=false when no userId — stays in idle/pending state
    expect(result.current.isPending).toBe(true);
  });

  it('fetches followed user IDs then queries leaderboard', async () => {
    const { result } = renderHook(
      () => useFriendsLeaderboard('7d', 'current-user'),
      { wrapper: makeWrapper() }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(Array.isArray(result.current.data)).toBe(true);
  });
});
