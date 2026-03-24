import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { CONFIG } from '@/constants/config';
import { PERIOD_PROFIT_KEY } from '@/types/leaderboard';
import type { TimePeriod } from '@/constants/config';
import type { LeaderboardEntry } from '@/types/leaderboard';

export function useGlobalLeaderboard(period: TimePeriod) {
  const col = PERIOD_PROFIT_KEY[period];

  return useQuery<LeaderboardEntry[]>({
    queryKey: ['leaderboard', 'global', period],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mv_leaderboard')
        .select('*')
        .order(col, { ascending: false })
        .limit(CONFIG.LEADERBOARD_PAGE_SIZE);
      if (error) throw error;
      return (data ?? []) as LeaderboardEntry[];
    },
    staleTime: CONFIG.LEADERBOARD_REFRESH_INTERVAL_MS,
  });
}

export function useFriendsLeaderboard(period: TimePeriod, userId: string | null | undefined) {
  const col = PERIOD_PROFIT_KEY[period];

  return useQuery<LeaderboardEntry[]>({
    queryKey: ['leaderboard', 'friends', period, userId],
    queryFn: async () => {
      const { data: follows, error: followsError } = await supabase
        .from('follows')
        .select('following_id')
        .eq('follower_id', userId!);

      if (followsError) throw followsError;

      const followedIds = (follows ?? []).map(f => f.following_id);
      if (followedIds.length === 0) return [];

      const { data, error } = await supabase
        .from('mv_leaderboard')
        .select('*')
        .in('user_id', followedIds)
        .order(col, { ascending: false });

      if (error) throw error;
      return (data ?? []) as LeaderboardEntry[];
    },
    enabled: !!userId,
    staleTime: CONFIG.LEADERBOARD_REFRESH_INTERVAL_MS,
  });
}
