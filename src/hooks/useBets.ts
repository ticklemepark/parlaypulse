import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import { CONFIG } from '@/constants/config';
import type { Bet, BetWithProfile } from '@/types/bet';
import type { Database } from '@/types/database';

type BetInsert = Database['public']['Tables']['bets']['Insert'];

const BET_WITH_PROFILE_QUERY = `
  *,
  profiles!bets_user_id_fkey (
    id, username, display_name, avatar_url, is_verified
  ),
  like_count:bet_likes(count),
  comment_count:bet_comments(count)
`.trim();

/** Paginated feed of all bets, newest first. Uses infinite query for "load more". */
export function useFeedBets() {
  const { userId } = useAuth();

  return useInfiniteQuery<BetWithProfile[]>({
    queryKey: ['bets', 'feed'],
    queryFn: async ({ pageParam }) => {
      let query = supabase
        .from('bets')
        .select(BET_WITH_PROFILE_QUERY)
        .order('created_at', { ascending: false })
        .limit(CONFIG.FEED_PAGE_SIZE);

      // Cursor-based pagination: page after the last item's created_at + id
      if (pageParam) {
        const { cursor_created_at, cursor_id } = pageParam as {
          cursor_created_at: string;
          cursor_id: string;
        };
        query = query.or(
          `created_at.lt.${cursor_created_at},and(created_at.eq.${cursor_created_at},id.lt.${cursor_id})`
        );
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as unknown as BetWithProfile[];
    },
    initialPageParam: null,
    getNextPageParam: (lastPage) => {
      if (lastPage.length < CONFIG.FEED_PAGE_SIZE) return undefined;
      const last = lastPage[lastPage.length - 1];
      return { cursor_created_at: last.created_at, cursor_id: last.id };
    },
    staleTime: 30 * 1000,
  });
}

/** All bets for a specific user (their profile/history view). */
export function useUserBets(userId: string | null | undefined) {
  return useQuery<Bet[]>({
    queryKey: ['bets', 'user', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bets')
        .select('*')
        .eq('user_id', userId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}

/** A single bet by ID (for the bet detail screen). */
export function useBet(betId: string | null | undefined) {
  return useQuery<BetWithProfile>({
    queryKey: ['bets', 'detail', betId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bets')
        .select(BET_WITH_PROFILE_QUERY)
        .eq('id', betId!)
        .single();
      if (error) throw error;
      return data as unknown as BetWithProfile;
    },
    enabled: !!betId,
  });
}

/** Create a new bet (manual entry). */
export function useCreateBet() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  return useMutation({
    mutationFn: async (bet: Omit<BetInsert, 'user_id'>) => {
      const { data, error } = await supabase
        .from('bets')
        .insert({ ...bet, user_id: userId! })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bets', 'feed'] });
      queryClient.invalidateQueries({ queryKey: ['bets', 'user', userId] });
    },
  });
}

/** Toggle like on a bet with optimistic update. */
export function useToggleLike(betId: string) {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  return useMutation({
    mutationFn: async ({ isLiked }: { isLiked: boolean }) => {
      if (isLiked) {
        const { error } = await supabase
          .from('bet_likes')
          .delete()
          .match({ user_id: userId!, bet_id: betId });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('bet_likes')
          .insert({ user_id: userId!, bet_id: betId });
        if (error) throw error;
      }
    },
    onMutate: async ({ isLiked }) => {
      await queryClient.cancelQueries({ queryKey: ['bets', 'detail', betId] });
      const prev = queryClient.getQueryData(['bets', 'detail', betId]);
      queryClient.setQueryData(['bets', 'detail', betId], (old: any) => ({
        ...old,
        is_liked_by_me: !isLiked,
        like_count: (old?.like_count ?? 0) + (isLiked ? -1 : 1),
      }));
      return { prev };
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(['bets', 'detail', betId], context?.prev);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['bets', 'detail', betId] });
    },
  });
}
