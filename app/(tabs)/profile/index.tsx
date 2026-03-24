import { useState, useCallback } from 'react';
import { ScrollView, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { PnLChart } from '@/components/profile/PnLChart';
import { StatsRow } from '@/components/profile/StatsRow';
import { BetHistoryList } from '@/components/profile/BetHistoryList';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { PullToRefresh } from '@/components/common/PullToRefresh';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useUserBets } from '@/hooks/useBets';
import { useGlobalLeaderboard } from '@/hooks/useLeaderboard';
import { COLORS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import type { TimePeriod } from '@/constants/config';
import type { Bet } from '@/types/bet';

export default function MyProfileScreen() {
  const { userId } = useAuth();
  const profileQuery = useProfile(userId);
  const betsQuery = useUserBets(userId);
  const leaderboardQuery = useGlobalLeaderboard('all');

  const [period, setPeriod] = useState<TimePeriod>('7d');

  const isRefetching =
    profileQuery.isRefetching || betsQuery.isRefetching;

  const handleRefresh = useCallback(() => {
    profileQuery.refetch();
    betsQuery.refetch();
  }, [profileQuery, betsQuery]);

  if (profileQuery.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  if (!profileQuery.data || !userId) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Could not load profile.</Text>
      </View>
    );
  }

  const profile = profileQuery.data;
  const bets = (betsQuery.data ?? []) as Bet[];
  const leaderboardEntry = leaderboardQuery.data?.find(e => e.user_id === userId);

  // Total wagered for ROI — sum of all entry fees
  const totalWagered = bets.reduce((sum, b) => sum + b.entry_fee, 0);

  return (
    <ErrorBoundary>
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <PullToRefresh refreshing={isRefetching} onRefresh={handleRefresh} />
        }
      >
        <ProfileHeader
          profile={profile}
          isOwn={true}
        />

        <PnLChart
          userId={userId}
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
