import { useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { BetCard } from './BetCard';
import { BetCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { PullToRefresh } from '@/components/common/PullToRefresh';
import { COLORS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import type { BetWithProfile } from '@/types/bet';

interface FeedListProps {
  bets: BetWithProfile[];
  isLoading: boolean;
  isRefetching: boolean;
  onRefresh: () => void;
  onEndReached: () => void;
  isFetchingNextPage: boolean;
  listRef?: React.RefObject<FlashList<BetWithProfile>>;
}

const SKELETON_COUNT = 5;
const ESTIMATED_ITEM_SIZE = 200;

function ListFooter({ isFetchingNextPage }: { isFetchingNextPage: boolean }) {
  if (!isFetchingNextPage) return <View style={styles.footer} />;
  return (
    <View style={styles.footer}>
      <BetCardSkeleton />
    </View>
  );
}

export function FeedList({
  bets,
  isLoading,
  isRefetching,
  onRefresh,
  onEndReached,
  isFetchingNextPage,
  listRef,
}: FeedListProps) {
  const internalRef = useRef<FlashList<BetWithProfile>>(null);
  const ref = listRef ?? internalRef;

  if (isLoading) {
    return (
      <View style={styles.skeletonContainer}>
        {Array.from({ length: SKELETON_COUNT }, (_, i) => (
          <BetCardSkeleton key={i} />
        ))}
      </View>
    );
  }

  if (bets.length === 0) {
    return (
      <EmptyState
        icon="🏆"
        title="No bets yet"
        subtitle="Be the first to post a pick!"
      />
    );
  }

  return (
    <FlashList
      ref={ref}
      data={bets}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <BetCard bet={item} />}
      estimatedItemSize={ESTIMATED_ITEM_SIZE}
      refreshControl={
        <PullToRefresh refreshing={isRefetching} onRefresh={onRefresh} />
      }
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      ListFooterComponent={<ListFooter isFetchingNextPage={isFetchingNextPage} />}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    paddingTop: SPACING.sm,
  },
  skeletonContainer: {
    flex: 1,
    paddingTop: SPACING.sm,
  },
  footer: {
    paddingBottom: SPACING.xxl,
  },
});
