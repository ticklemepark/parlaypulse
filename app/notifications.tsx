import { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { EmptyState } from '@/components/common/EmptyState';
import { PullToRefresh } from '@/components/common/PullToRefresh';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { timeAgo } from '@/lib/utils';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/constants/theme';
import type { Database } from '@/types/database';

type Notification = Database['public']['Tables']['notifications']['Row'];

const NOTIF_ICONS: Record<Notification['type'], React.ComponentProps<typeof Ionicons>['name']> = {
  new_follower: 'person-add-outline',
  bet_settled:  'checkmark-circle-outline',
  trending:     'flame-outline',
  system:       'information-circle-outline',
};

function useNotifications(userId: string | null) {
  return useQuery<Notification[]>({
    queryKey: ['notifications', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId!)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!userId,
  });
}

function navigateFromNotification(notif: Notification) {
  const data = notif.data as Record<string, string> | null;
  switch (notif.type) {
    case 'new_follower':
      if (data?.user_id) router.push(`/user/${data.user_id}`);
      break;
    case 'bet_settled':
    case 'trending':
      if (data?.bet_id) router.push(`/(tabs)/feed/${data.bet_id}`);
      break;
    default:
      break;
  }
}

export default function NotificationsScreen() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const { data: notifications, isLoading, isRefetching, refetch } = useNotifications(userId);

  const markRead = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', userId] });
    },
  });

  const handleTap = useCallback((notif: Notification) => {
    if (!notif.is_read) markRead.mutate([notif.id]);
    navigateFromNotification(notif);
  }, [markRead]);

  const handleMarkAllRead = useCallback(() => {
    const unreadIds = (notifications ?? [])
      .filter(n => !n.is_read)
      .map(n => n.id);
    if (unreadIds.length > 0) markRead.mutate(unreadIds);
  }, [notifications, markRead]);

  const unreadCount = (notifications ?? []).filter(n => !n.is_read).length;

  return (
    <ErrorBoundary>
      <Stack.Screen
        options={{
          title: 'Notifications',
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.text,
          headerRight: unreadCount > 0
            ? () => (
                <TouchableOpacity onPress={handleMarkAllRead} style={styles.markAllBtn}>
                  <Text style={styles.markAllText}>Mark all read</Text>
                </TouchableOpacity>
              )
            : undefined,
        }}
      />

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={notifications ?? []}
          keyExtractor={(item) => item.id}
          style={styles.list}
          refreshControl={
            <PullToRefresh refreshing={isRefetching} onRefresh={refetch} />
          }
          ListEmptyComponent={
            <EmptyState
              icon="🔔"
              title="No notifications yet"
              subtitle="When someone follows you or your bets settle, you'll see it here."
            />
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.row, !item.is_read && styles.rowUnread]}
              onPress={() => handleTap(item)}
              activeOpacity={0.75}
            >
              <View style={[styles.iconWrap, !item.is_read && styles.iconWrapUnread]}>
                <Ionicons
                  name={NOTIF_ICONS[item.type]}
                  size={20}
                  color={item.is_read ? COLORS.textMuted : COLORS.primary}
                />
              </View>

              <View style={styles.textBlock}>
                <Text style={[styles.title, !item.is_read && styles.titleUnread]} numberOfLines={2}>
                  {item.title}
                </Text>
                {item.body ? (
                  <Text style={styles.body} numberOfLines={2}>{item.body}</Text>
                ) : null}
                <Text style={styles.time}>{timeAgo(item.created_at)}</Text>
              </View>

              {!item.is_read && <View style={styles.unreadDot} />}
            </TouchableOpacity>
          )}
        />
      )}
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  markAllBtn: { paddingHorizontal: SPACING.md },
  markAllText: { ...TYPOGRAPHY.label, color: COLORS.primary, fontSize: 13 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: SPACING.lg,
    gap: SPACING.md,
    backgroundColor: COLORS.background,
  },
  rowUnread: {
    backgroundColor: 'rgba(99,102,241,0.06)',
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconWrapUnread: {
    backgroundColor: 'rgba(99,102,241,0.15)',
  },
  textBlock: { flex: 1 },
  title: { ...TYPOGRAPHY.body, color: COLORS.textSecondary },
  titleUnread: { color: COLORS.text, fontWeight: '600' },
  body: { ...TYPOGRAPHY.bodySmall, color: COLORS.textMuted, marginTop: 2 },
  time: { ...TYPOGRAPHY.caption, color: COLORS.textMuted, marginTop: 4 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginTop: 6,
    flexShrink: 0,
  },
  separator: { height: 1, backgroundColor: COLORS.border },
});
