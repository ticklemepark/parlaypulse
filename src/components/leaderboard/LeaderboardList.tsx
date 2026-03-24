import { View, StyleSheet } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { LeaderboardRow } from './LeaderboardRow';
import { LeaderboardRowSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { PullToRefresh } from '@/components/common/PullToRefresh';
import { COLORS, SPACING } from '@/constants/theme';
import type { LeaderboardEntry } from '@/types/leaderboard';
import type { TimePeriod } from '@/constants/config';

interface LeaderboardListProps {
  entries: LeaderboardEntry[];
  period: TimePeriod;
  isLoading: boolean;
  isRefetching: boolean;
  onRefresh: () => void;
  emptyIcon?: string;
  emptyTitle: string;
  emptySubtitle?: string;
}

const SKELETON_COUNT = 8;
const ESTIMATED_ITEM_SIZE = 60;

export function LeaderboardList({
  entries,
  period,
  isLoading,
  isRefetching,
  onRefresh,
  emptyIcon,
  emptyTitle,
  emptySubtitle,
}: LeaderboardListProps) {
  if (isLoading) {
    return (
      <View style={styles.skeletons}>
        {Array.from({ length: SKELETON_COUNT }, (_, i) => (
          <LeaderboardRowSkeleton key={i} />
        ))}
      </View>
    );
  }

  if (entries.length === 0) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        subtitle={emptySubtitle}
      />
    );
  }

  return (
    <FlashList
      data={entries}
      keyExtractor={(item) => item.user_id}
      renderItem={({ item, index }) => (
        <LeaderboardRow entry={item} rank={index + 1} period={period} />
      )}
      estimatedItemSize={ESTIMATED_ITEM_SIZE}
      refreshControl={
        <PullToRefresh refreshing={isRefetching} onRefresh={onRefresh} />
      }
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  skeletons: {
    flex: 1,
    paddingTop: SPACING.sm,
  },
  list: {
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xxl,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginLeft: 28 + 32 + SPACING.sm * 3 + SPACING.lg, // align with name column
  },
});
