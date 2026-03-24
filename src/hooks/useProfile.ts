import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from './useAuth';
import type { ProfileWithStats } from '@/types/profile';
import type { Database } from '@/types/database';

type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export function useProfile(userId: string | null | undefined) {
  const { userId: currentUserId } = useAuth();

  return useQuery<ProfileWithStats>({
    queryKey: ['profile', userId],
    queryFn: async () => {
      const [profileRes, followerRes, followingRes, isFollowingRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId!).single(),

        // Follower count: how many people follow this user
        supabase
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('following_id', userId!),

        // Following count: how many people this user follows
        supabase
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('follower_id', userId!),

        // Is current user following this profile?
        currentUserId && currentUserId !== userId
          ? supabase
              .from('follows')
              .select('*', { count: 'exact', head: true })
              .eq('follower_id', currentUserId)
              .eq('following_id', userId!)
          : Promise.resolve({ count: 0, error: null }),
      ]);

      if (profileRes.error) throw profileRes.error;

      return {
        ...profileRes.data,
        follower_count: followerRes.count ?? 0,
        following_count: followingRes.count ?? 0,
        is_following: (isFollowingRes.count ?? 0) > 0,
      };
    },
    enabled: !!userId,
  });
}

/** Update the current user's own profile fields. */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  return useMutation({
    mutationFn: async (update: ProfileUpdate) => {
      const { error } = await supabase
        .from('profiles')
        .update(update)
        .eq('id', userId!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', userId] });
    },
  });
}
