import { useState, useCallback } from 'react';
import { ScrollView, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { PnLChart } from '@/components/profile/PnLChart';
import { StatsRow } from '@/components/profile/StatsRow';
import { BetHistoryList } from '@/components/profile/BetHistoryList';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { PullToRefresh } from '@/components/common/PullToRefresh';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useUserBets } from '@/hooks/useBets';
import { useToggleFollow } from '@/hooks/useFollow';
import { useGlobalLeaderboard } from '@/hooks/useLeaderboard';
import { COLORS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import type { TimePeriod } from '@/constants/config';
import type { Bet } from '@/types/bet';

export default function UserProfileScreen() {
  const { userId: targetId } = useLocalSearchParams<{ userId: string }>();
  const { userId: currentUserId } = useAuth();

  const profileQuery = useProfile(targetId);
  const betsQuery = useUserBets(targetId);
  const leaderboardQuery = useGlobalLeaderboard('all');
  const toggleFollow = useToggleFollow(targetId ?? '');

  const [period, setPeriod] = useState<TimePeriod>('7d');

  const isRefetching = profileQuery.isRefetching || betsQuery.isRefetching;

  const handleRefresh = useCallback(() => {
    profileQuery.refetch();
    betsQuery.refetch();
  }, [profileQuery, betsQuery]);

  const handleFollowToggle = useCallback(() => {
    if (!profileQuery.data) return;
    toggleFollow.mutate({ isFollowing: profileQuery.data.is_following });
  }, [profileQuery.data, toggleFollow]);

  if (profileQuery.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  if (!profileQuery.data || !targetId) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>User not found.</Text>
      </View>
    );
  }

  const profile = profileQuery.data;
  const bets = (betsQuery.data ?? []) as Bet[];
  const leaderboardEntry = leaderboardQuery.data?.find(e => e.user_id === targetId);
  const totalWagered = bets.reduce((sum, b) => sum + b.entry_fee, 0);
  const isOwn = targetId === currentUserId;

  return (
    <ErrorBoundary>
      <Stack.Screen
        options={{
          title: `@${profile.username}`,
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.text,
        }}
      />
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <PullToRefresh refreshing={isRefetching} onRefresh={handleRefresh} />
        }
      >
        <ProfileHeader
          profile={profile}
          isOwn={isOwn}
          isFollowToggling={toggleFollow.isPending}
          onFollowToggle={handleFollowToggle}
        />

        <PnLChart
          userId={targetId}
          onPeriodChange={setPeriod}
          initialPeriod={period}
        />

        {leaderboardEntry && (
          <StatsRow
            entry={leaderboardEntry}
            period={period}
            totalWagered={totalWagered}
          />
        )}

        <Text style={styles.sectionTitle}>Bet History</Text>

        <BetHistoryList bets={bets} isLoading={betsQuery.isLoading} />

        <View style={styles.bottomPad} />
      </ScrollView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  errorText: { ...TYPOGRAPHY.body, color: COLORS.textMuted },
  sectionTitle: {
    ...TYPOGRAPHY.label,
    color: COLORS.textSecondary,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  bottomPad: { height: SPACING.xxl },
});
