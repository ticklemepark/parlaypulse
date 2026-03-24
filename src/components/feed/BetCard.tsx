import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { formatCurrency, timeAgo, sportEmoji } from '@/lib/utils';
import { useToggleLike } from '@/hooks/useBets';
import { useAuth } from '@/hooks/useAuth';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/constants/theme';
import type { BetWithProfile, Pick } from '@/types/bet';

const MAX_PICKS_SHOWN = 4;

interface BetCardProps {
  bet: BetWithProfile;
}

export function BetCard({ bet }: BetCardProps) {
  const { isAuthenticated } = useAuth();
  const toggleLike = useToggleLike(bet.id);

  const picks = bet.picks as Pick[];
  const visiblePicks = picks.slice(0, MAX_PICKS_SHOWN);
  const hiddenCount = picks.length - visiblePicks.length;

  const statusColor =
    bet.status === 'won' ? COLORS.success :
    bet.status === 'lost' ? COLORS.error :
    COLORS.warning;

  const hasBorderAccent = bet.status === 'won' || bet.status === 'lost';

  const handleLike = () => {
    if (!isAuthenticated) return;
    toggleLike.mutate({ isLiked: bet.is_liked_by_me });
  };

  return (
    <Card
      onPress={() => router.push(`/(tabs)/feed/${bet.id}`)}
      padding={0}
      style={[styles.card, hasBorderAccent && { borderColor: statusColor }]}
    >
      {/* Status accent bar */}
      {hasBorderAccent && (
        <View style={[styles.accentBar, { backgroundColor: statusColor }]} />
      )}

      <View style={styles.inner}>
        {/* Header: avatar + user info + status badge */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.push(`/user/${bet.profiles.id}`)}
            activeOpacity={0.8}
          >
            <Avatar
              uri={bet.profiles.avatar_url}
              displayName={bet.profiles.display_name}
              size="sm"
              showVerified={bet.profiles.is_verified}
            />
          </TouchableOpacity>

          <View style={styles.userInfo}>
            <Text style={styles.displayName} numberOfLines={1}>
              {bet.profiles.display_name}
            </Text>
            <Text style={styles.username} numberOfLines={1}>
              @{bet.profiles.username} · {timeAgo(bet.created_at)}
            </Text>
          </View>

          <StatusBadge status={bet.status} size="sm" />
        </View>

        {/* Sport + entry type row */}
        <View style={styles.metaRow}>
          <Text style={styles.sportEmoji}>{sportEmoji(bet.sport)}</Text>
          <Text style={styles.sport}>{bet.sport.toUpperCase()}</Text>
          <Text style={styles.bullet}>·</Text>
          <Text style={styles.entryType}>{bet.entry_type}</Text>
        </View>

        {/* Picks */}
        <View style={styles.picks}>
          {visiblePicks.map((pick, i) => (
            <PickRow key={i} pick={pick} />
          ))}
          {hiddenCount > 0 && (
            <Text style={styles.morePicks}>+{hiddenCount} more pick{hiddenCount > 1 ? 's' : ''}</Text>
          )}
        </View>

        {/* Footer: fee/payout + social actions */}
        <View style={styles.footer}>
          <PnLTag bet={bet} />

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={handleLike}
              activeOpacity={0.7}
            >
              <Ionicons
                name={bet.is_liked_by_me ? 'heart' : 'heart-outline'}
                size={18}
                color={bet.is_liked_by_me ? COLORS.error : COLORS.textMuted}
              />
              {bet.like_count > 0 && (
                <Text style={styles.actionCount}>{bet.like_count}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => router.push(`/(tabs)/feed/${bet.id}`)}
              activeOpacity={0.7}
            >
              <Ionicons name="chatbubble-outline" size={17} color={COLORS.textMuted} />
              {bet.comment_count > 0 && (
                <Text style={styles.actionCount}>{bet.comment_count}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Card>
  );
}

function PickRow({ pick }: { pick: Pick }) {
  const resultColor =
    pick.result === 'hit' ? COLORS.success :
    pick.result === 'miss' ? COLORS.error :
    COLORS.textSecondary;

  const directionIcon =
    pick.pick_type === 'higher' ? '↑' : '↓';

  return (
    <View style={styles.pickRow}>
      <Text style={styles.pickResult} numberOfLines={1}>
        {pick.result === 'hit' ? '✓' : pick.result === 'miss' ? '✗' : '·'}
      </Text>
      <Text style={[styles.pickPlayer, { color: resultColor === COLORS.textSecondary ? COLORS.text : resultColor }]} numberOfLines={1}>
        {pick.player_name}
      </Text>
      <Text style={styles.pickStat} numberOfLines={1}>
        {directionIcon} {pick.line} {pick.stat_type}
      </Text>
    </View>
  );
}

function PnLTag({ bet }: { bet: BetWithProfile }) {
  if (bet.status === 'pending') {
    return (
      <View style={styles.pnlTag}>
        <Text style={styles.pnlFee}>
          Entry: <Text style={styles.pnlAmount}>{formatCurrency(bet.entry_fee)}</Text>
        </Text>
      </View>
    );
  }

  const isWin = bet.net_result !== null && bet.net_result >= 0;
  const color = isWin ? COLORS.success : COLORS.error;

  return (
    <View style={styles.pnlTag}>
      <Text style={[styles.pnlAmount, { color }]}>
        {formatCurrency(bet.net_result, true)}
      </Text>
      <Text style={styles.pnlFee}> on {formatCurrency(bet.entry_fee)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    overflow: 'hidden',
    padding: 0,
  },
  accentBar: {
    height: 3,
  },
  inner: {
    padding: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  userInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
    marginRight: SPACING.sm,
  },
  displayName: {
    ...TYPOGRAPHY.label,
    color: COLORS.text,
  },
  username: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sportEmoji: {
    fontSize: 14,
    marginRight: 4,
  },
  sport: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  bullet: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginHorizontal: 4,
  },
  entryType: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    textTransform: 'capitalize',
  },
  picks: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.sm,
    marginBottom: SPACING.sm,
    gap: 4,
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pickResult: {
    fontSize: 11,
    width: 12,
    color: COLORS.textMuted,
  },
  pickPlayer: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    flex: 1,
  },
  pickStat: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    flexShrink: 0,
  },
  morePicks: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.sm,
    marginTop: SPACING.xs,
  },
  pnlTag: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  pnlAmount: {
    ...TYPOGRAPHY.label,
    color: COLORS.text,
  },
  pnlFee: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  actions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
  },
  actionCount: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
});
