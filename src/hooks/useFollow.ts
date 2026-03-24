import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';

/**
 * Toggle follow/unfollow for a target user.
 * Applies an optimistic update to the target's profile query so the
 * follow button flips instantly without waiting for the server round-trip.
 */
export function useToggleFollow(targetUserId: string) {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  return useMutation({
    mutationFn: async ({ isFollowing }: { isFollowing: boolean }) => {
      if (isFollowing) {
        const { error } = await supabase
          .from('follows')
          .delete()
          .match({ follower_id: userId!, following_id: targetUserId });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('follows')
          .insert({ follower_id: userId!, following_id: targetUserId });
        if (error) throw error;
      }
    },
    onMutate: async ({ isFollowing }) => {
      await queryClient.cancelQueries({ queryKey: ['profile', targetUserId] });
      const prev = queryClient.getQueryData(['profile', targetUserId]);
      queryClient.setQueryData(['profile', targetUserId], (old: any) => ({
        ...old,
        is_following: !isFollowing,
        follower_count: (old?.follower_count ?? 0) + (isFollowing ? -1 : 1),
      }));
      return { prev };
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(['profile', targetUserId], context?.prev);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', targetUserId] });
      // Friends leaderboard membership changes when follows change
      queryClient.invalidateQueries({ queryKey: ['leaderboard', 'friends'] });
    },
  });
}
