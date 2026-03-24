import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { useBet, useToggleLike } from '@/hooks/useBets';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, timeAgo, sportEmoji } from '@/lib/utils';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/constants/theme';
import type { Pick } from '@/types/bet';

export default function BetDetailScreen() {
  const { betId } = useLocalSearchParams<{ betId: string }>();
  const { data: bet, isLoading, isError } = useBet(betId);
  const { isAuthenticated } = useAuth();
  const toggleLike = useToggleLike(betId ?? '');

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  if (isError || !bet) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Bet not found.</Text>
      </View>
    );
  }

  const picks = bet.picks as Pick[];
  const isWon = bet.status === 'won';
  const isLost = bet.status === 'lost';
  const accentColor = isWon ? COLORS.success : isLost ? COLORS.error : COLORS.warning;

  return (
    <ErrorBoundary>
      <Stack.Screen
        options={{
          title: `@${bet.profiles.username}'s bet`,
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.text,
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* User header */}
        <TouchableOpacity
          style={styles.userHeader}
          onPress={() => router.push(`/user/${bet.profiles.id}`)}
          activeOpacity={0.8}
        >
          <Avatar
            uri={bet.profiles.avatar_url}
            displayName={bet.profiles.display_name}
            size="md"
            showVerified={bet.profiles.is_verified}
          />
          <View style={styles.userMeta}>
            <Text style={styles.displayName}>{bet.profiles.display_name}</Text>
            <Text style={styles.username}>@{bet.profiles.username} · {timeAgo(bet.created_at)}</Text>
          </View>
          <StatusBadge status={bet.status} />
        </TouchableOpacity>

        {/* P&L summary card */}
        <Card elevated style={[styles.pnlCard, { borderColor: accentColor, borderWidth: 1 }]}>
          <View style={styles.pnlRow}>
            <View style={styles.pnlStat}>
              <Text style={styles.pnlLabel}>Entry</Text>
              <Text style={styles.pnlValue}>{formatCurrency(bet.entry_fee)}</Text>
            </View>
            <Ionicons name="arrow-forward" size={16} color={COLORS.textMuted} />
            <View style={styles.pnlStat}>
              <Text style={styles.pnlLabel}>
                {bet.status === 'pending' ? 'To Win' : 'Result'}
              </Text>
              <Text style={[styles.pnlValue, { color: accentColor }]}>
                {bet.status === 'pending'
                  ? formatCurrency(bet.payout)
                  : formatCurrency(bet.net_result, true)}
              </Text>
            </View>
          </View>

          <View style={styles.pnlMeta}>
            <Text style={styles.metaChip}>
              {sportEmoji(bet.sport)} {bet.sport.toUpperCase()}
            </Text>
            <Text style={styles.metaBullet}>·</Text>
            <Text style={styles.metaChip}>{bet.entry_type}</Text>
            <Text style={styles.metaBullet}>·</Text>
            <Text style={styles.metaChip}>
              {new Date(bet.event_date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })}
            </Text>
          </View>
        </Card>

        {/* Picks */}
        <Text style={styles.sectionTitle}>Picks ({picks.length})</Text>
        <Card padding={0} style={styles.picksCard}>
          {picks.map((pick, i) => (
            <PickDetailRow key={i} pick={pick} isLast={i === picks.length - 1} />
          ))}
        </Card>

        {/* Social actions */}
        <View style={styles.socialRow}>
          <TouchableOpacity
            style={styles.socialBtn}
            onPress={() => isAuthenticated && toggleLike.mutate({ isLiked: bet.is_liked_by_me })}
            activeOpacity={0.7}
          >
            <Ionicons
              name={bet.is_liked_by_me ? 'heart' : 'heart-outline'}
              size={22}
              color={bet.is_liked_by_me ? COLORS.error : COLORS.textSecondary}
            />
            <Text style={styles.socialCount}>
              {bet.like_count} {bet.like_count === 1 ? 'like' : 'likes'}
            </Text>
          </TouchableOpacity>

          <View style={styles.socialBtn}>
            <Ionicons name="chatbubble-outline" size={21} color={COLORS.textSecondary} />
            <Text style={styles.socialCount}>
              {bet.comment_count} {bet.comment_count === 1 ? 'comment' : 'comments'}
            </Text>
          </View>
        </View>
      </ScrollView>
    </ErrorBoundary>
  );
}

function PickDetailRow({ pick, isLast }: { pick: Pick; isLast: boolean }) {
  const resultColor =
    pick.result === 'hit' ? COLORS.success :
    pick.result === 'miss' ? COLORS.error :
    COLORS.textMuted;

  const resultIcon =
    pick.result === 'hit' ? 'checkmark-circle' :
    pick.result === 'miss' ? 'close-circle' :
    'ellipse-outline';

  return (
    <View style={[styles.pickRow, !isLast && styles.pickRowBorder]}>
      <Ionicons name={resultIcon as any} size={20} color={resultColor} />
      <View style={styles.pickInfo}>
        <Text style={styles.pickPlayer}>{pick.player_name}</Text>
        <Text style={styles.pickStat}>
          {pick.pick_type === 'higher' ? '↑' : '↓'} {pick.line} {pick.stat_type}
        </Text>
      </View>
      {pick.result && (
        <Text style={[styles.pickResultLabel, { color: resultColor }]}>
          {pick.result === 'hit' ? 'Hit' : 'Miss'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  errorText: { ...TYPOGRAPHY.body, color: COLORS.textMuted },

  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  userMeta: { flex: 1, marginLeft: SPACING.sm, marginRight: SPACING.sm },
  displayName: { ...TYPOGRAPHY.label, color: COLORS.text },
  username: { ...TYPOGRAPHY.caption, color: COLORS.textMuted, marginTop: 2 },

  pnlCard: { marginBottom: SPACING.lg },
  pnlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: SPACING.md,
  },
  pnlStat: { alignItems: 'center' },
  pnlLabel: { ...TYPOGRAPHY.caption, color: COLORS.textMuted, marginBottom: 2 },
  pnlValue: { ...TYPOGRAPHY.h2, color: COLORS.text },
  pnlMeta: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.sm,
    flexWrap: 'wrap',
    gap: 4,
  },
  metaChip: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary },
  metaBullet: { ...TYPOGRAPHY.caption, color: COLORS.textMuted },

  sectionTitle: {
    ...TYPOGRAPHY.label,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  picksCard: { marginBottom: SPACING.lg, overflow: 'hidden' },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  pickRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickInfo: { flex: 1 },
  pickPlayer: { ...TYPOGRAPHY.body, color: COLORS.text, fontWeight: '600' },
  pickStat: { ...TYPOGRAPHY.caption, color: COLORS.textMuted, marginTop: 2 },
  pickResultLabel: { ...TYPOGRAPHY.label, fontSize: 12 },

  socialRow: {
    flexDirection: 'row',
    gap: SPACING.xl,
    paddingTop: SPACING.sm,
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  socialCount: { ...TYPOGRAPHY.body, color: COLORS.textSecondary },
});
