import { useRef, useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { FeedList } from '@/components/feed/FeedList';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { supabase } from '@/lib/supabase';
import { useFeedBets } from '@/hooks/useBets';
import { queryClient } from '@/lib/queryClient';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/constants/theme';
import { CONFIG } from '@/constants/config';
import type { BetWithProfile } from '@/types/bet';

export default function FeedScreen() {
  const {
    data,
    isLoading,
    isRefetching,
    refetch,
    fetchNextPage,
    isFetchingNextPage,
    hasNextPage,
  } = useFeedBets();

  const listRef = useRef<FlashList<BetWithProfile>>(null);
  const [newBetCount, setNewBetCount] = useState(0);

  // Flatten pages into a single array for FeedList
  const bets = data?.pages.flat() ?? [];

  // Realtime: subscribe to new bets inserted by anyone
  useEffect(() => {
    const channel = supabase
      .channel('feed-new-bets')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'bets' },
        () => {
          setNewBetCount(prev => prev + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleNewBetToast = useCallback(() => {
    setNewBetCount(0);
    // Invalidate feed cache so the next scroll-to-top shows fresh data
    queryClient.invalidateQueries({ queryKey: ['bets', 'feed'] });
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <ErrorBoundary>
      <View style={styles.container}>
        {/* New-bet toast pill */}
        {newBetCount > 0 && (
          <TouchableOpacity
            style={styles.toast}
            onPress={handleNewBetToast}
            activeOpacity={0.85}
          >
            <Text style={styles.toastText}>
              ↑ {newBetCount} new bet{newBetCount > 1 ? 's' : ''}
            </Text>
          </TouchableOpacity>
        )}

        <FeedList
          bets={bets}
          isLoading={isLoading}
          isRefetching={isRefetching}
          onRefresh={refetch}
          onEndReached={handleEndReached}
          isFetchingNextPage={isFetchingNextPage}
          listRef={listRef}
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
  toast: {
    position: 'absolute',
    top: SPACING.md,
    alignSelf: 'center',
    zIndex: 10,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  toastText: {
    ...TYPOGRAPHY.label,
    color: '#fff',
  },
});
