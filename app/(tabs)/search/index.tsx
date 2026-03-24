import { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@expo/vector-icons';
import { SearchResultRow } from '@/components/search/SearchResultRow';
import { LeaderboardRowSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { useSearch } from '@/hooks/useSearch';
import { useGlobalLeaderboard } from '@/hooks/useLeaderboard';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { queryClient } from '@/lib/queryClient';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/constants/theme';
import type { SearchUser } from '@/components/search/SearchResultRow';
import type { Profile } from '@/types/profile';
import type { LeaderboardEntry } from '@/types/leaderboard';

const SUGGESTED_COUNT = 10;
const SKELETON_COUNT = 6;
const ESTIMATED_ITEM_SIZE = 64;

function profileToUser(p: Profile): SearchUser {
  return { id: p.id, username: p.username, display_name: p.display_name, avatar_url: p.avatar_url, is_verified: p.is_verified };
}

function leaderboardToUser(e: LeaderboardEntry): SearchUser {
  return { id: e.user_id, username: e.username, display_name: e.display_name, avatar_url: e.avatar_url, is_verified: e.is_verified };
}

export default function SearchScreen() {
  const { userId, isAuthenticated } = useAuth();
  const { inputValue, setInputValue, results, isLoading, isEmpty, showSuggested } = useSearch();
  const suggestedQuery = useGlobalLeaderboard('all');

  const inputRef = useRef<TextInput>(null);

  // Set of following IDs maintained locally to avoid per-row queries
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());

  // Fetch current user's follows once on mount
  useEffect(() => {
    if (!userId) return;
    supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', userId)
      .then(({ data }) => {
        setFollowingIds(new Set(data?.map(f => f.following_id) ?? []));
      });
  }, [userId]);

  const handleFollowToggle = useCallback(
    async (targetId: string, isFollowing: boolean) => {
      if (!isAuthenticated) return;

      // Optimistic UI update
      setFollowingIds(prev => {
        const next = new Set(prev);
        isFollowing ? next.delete(targetId) : next.add(targetId);
        return next;
      });
      setTogglingIds(prev => new Set(prev).add(targetId));

      try {
        if (isFollowing) {
          await supabase
            .from('follows')
            .delete()
            .match({ follower_id: userId!, following_id: targetId });
        } else {
          await supabase
            .from('follows')
            .insert({ follower_id: userId!, following_id: targetId });
        }
        // Keep profile + leaderboard caches in sync
        queryClient.invalidateQueries({ queryKey: ['profile', targetId] });
        queryClient.invalidateQueries({ queryKey: ['leaderboard', 'friends'] });
      } catch {
        // Roll back on error
        setFollowingIds(prev => {
          const next = new Set(prev);
          isFollowing ? next.add(targetId) : next.delete(targetId);
          return next;
        });
      } finally {
        setTogglingIds(prev => {
          const next = new Set(prev);
          next.delete(targetId);
          return next;
        });
      }
    },
    [isAuthenticated, userId]
  );

  const displayUsers: SearchUser[] = showSuggested
    ? (suggestedQuery.data ?? []).slice(0, SUGGESTED_COUNT).map(leaderboardToUser)
    : results.map(profileToUser);

  const isListLoading = showSuggested ? suggestedQuery.isLoading : isLoading;

  return (
    <ErrorBoundary>
      <View style={styles.container}>
        {/* Search bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} style={styles.searchIcon} />
          <TextInput
            ref={inputRef}
            style={styles.input}
            placeholder="Search bettors..."
            placeholderTextColor={COLORS.textMuted}
            value={inputValue}
            onChangeText={setInputValue}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            selectionColor={COLORS.primary}
          />
          {inputValue.length > 0 && (
            <TouchableOpacity onPress={() => setInputValue('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Section header */}
        {showSuggested && (
          <Text style={styles.sectionLabel}>Suggested</Text>
        )}

        {/* Results list */}
        {isListLoading ? (
          <View style={styles.skeletons}>
            {Array.from({ length: SKELETON_COUNT }, (_, i) => (
              <LeaderboardRowSkeleton key={i} />
            ))}
          </View>
        ) : isEmpty ? (
          <EmptyState
            icon="🔍"
            title="No results"
            subtitle={`No bettors found for "${inputValue}"`}
          />
        ) : (
          <FlashList
            data={displayUsers}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <SearchResultRow
                user={item}
                isFollowing={followingIds.has(item.id)}
                isSelf={item.id === userId}
                onFollowToggle={handleFollowToggle}
                isToggling={togglingIds.has(item.id)}
              />
            )}
            estimatedItemSize={ESTIMATED_ITEM_SIZE}
            onScrollBeginDrag={Keyboard.dismiss}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchIcon: {
    marginRight: SPACING.xs,
  },
  input: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    paddingVertical: SPACING.sm + 2,
    minHeight: 44,
  },
  sectionLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  skeletons: {
    flex: 1,
    paddingTop: SPACING.sm,
  },
  list: {
    paddingBottom: SPACING.xxl,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginLeft: SPACING.lg + 40 + SPACING.sm, // align with name column
  },
});
