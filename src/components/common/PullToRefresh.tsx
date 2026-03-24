import { RefreshControl, RefreshControlProps } from 'react-native';
import { COLORS } from '@/constants/theme';

interface PullToRefreshProps {
  refreshing: boolean;
  onRefresh: () => void;
}

/**
 * Pre-styled RefreshControl. Pass directly to the `refreshControl` prop of
 * ScrollView, FlatList, or FlashList.
 *
 * Example:
 *   <FlashList
 *     refreshControl={<PullToRefresh refreshing={isRefetching} onRefresh={refetch} />}
 *   />
 */
export function PullToRefresh({ refreshing, onRefresh }: PullToRefreshProps) {
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={COLORS.primary}
      colors={[COLORS.primary]}
      progressBackgroundColor={COLORS.surface}
    />
  );
}
