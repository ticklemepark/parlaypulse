import { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LeaderboardList } from '@/components/leaderboard/LeaderboardList';
import { TimePeriodTabs } from '@/components/leaderboard/TimePeriodTabs';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { useGlobalLeaderboard, useFriendsLeaderboard } from '@/hooks/useLeaderboard';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { queryClient } from '@/lib/queryClient';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/constants/theme';
import type { TimePeriod } from '@/constants/config';

type BoardTab = 'global' | 'friends';

export default function LeaderboardScreen() {
  const [tab, setTab] = useState<BoardTab>('global');
  const [period, setPeriod] = useState<TimePeriod>('7d');
  const { userId } = useAuth();

  const globalQuery = useGlobalLeaderboard(period);
  const friendsQuery = useFriendsLeaderboard(period, userId);

  const activeQuery = tab === 'global' ? globalQuery : friendsQuery;

  const handleRefresh = useCallback(async () => {
    // Ask Supabase to refresh the MV, then invalidate local cache
    try {
      await supabase.functions.invoke('refresh-leaderboard');
    } catch {
      // Edge Function may not be deployed in dev — fall through to cache invalidation
    }
    queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
  }, []);

  return (
    <ErrorBoundary>
      <View style={styles.container}>
        {/* Friends / Global toggle */}
        <View style={styles.topBar}>
          <View style={styles.tabToggle}>
            {(['global', 'friends'] as BoardTab[]).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setTab(t)}
                activeOpacity={0.8}
                style={[styles.toggleBtn, tab === t && styles.toggleBtnActive]}
              >
                <Text style={[styles.toggleLabel, tab === t && styles.toggleLabelActive]}>
                  {t === 'global' ? 'Global' : 'Friends'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TimePeriodTabs selected={period} onChange={setPeriod} />
        </View>

        <LeaderboardList
          entries={activeQuery.data ?? []}
          period={period}
          isLoading={activeQuery.isLoading}
          isRefetching={activeQuery.isRefetching}
          onRefresh={handleRefresh}
          emptyIcon={tab === 'friends' ? '👥' : '🏆'}
          emptyTitle={
            tab === 'friends'
              ? 'No friends yet'
              : 'Leaderboard is empty'
          }
          emptySubtitle={
            tab === 'friends'
              ? 'Follow bettors from the Search tab to see their rankings here.'
              : 'Be the first to post a bet!'
          }
        />
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 3,
    gap: 2,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: SPACING.xs + 2,
    alignItems: 'center',
    borderRadius: RADIUS.md,
  },
  toggleBtnActive: {
    backgroundColor: COLORS.surfaceElevated,
  },
  toggleLabel: {
    ...TYPOGRAPHY.label,
    color: COLORS.textMuted,
  },
  toggleLabelActive: {
    color: COLORS.text,
  },
});
