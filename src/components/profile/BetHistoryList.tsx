import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { formatCurrency, sportEmoji, timeAgo } from '@/lib/utils';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/constants/theme';
import type { Bet, Pick } from '@/types/bet';

interface BetHistoryListProps {
  bets: Bet[];
  isLoading?: boolean;
}

const INITIAL_COUNT = 5;

function pickSummary(picks: Pick[]): string {
  if (picks.length === 0) return 'No picks';
  const first = picks[0];
  const dir = first.pick_type === 'higher' ? '↑' : '↓';
  const rest = picks.length > 1 ? ` +${picks.length - 1} more` : '';
  return `${first.player_name} ${dir}${rest}`;
}

function BetHistoryRow({ bet }: { bet: Bet }) {
  const picks = bet.picks as Pick[];
  const isWon = bet.status === 'won';
  const isLost = bet.status === 'lost';
  const resultColor = isWon ? COLORS.success : isLost ? COLORS.error : COLORS.textMuted;

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={() => router.push(`/(tabs)/feed/${bet.id}`)}
      activeOpacity={0.75}
    >
      {/* Left: sport + date */}
      <View style={styles.sportCol}>
        <Text style={styles.sportEmoji}>{sportEmoji(bet.sport)}</Text>
        <Text style={styles.date}>
          {new Date(bet.event_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </Text>
      </View>

      {/* Middle: pick summary + entry type */}
      <View style={styles.middleCol}>
        <Text style={styles.pickSummary} numberOfLines={1}>{pickSummary(picks)}</Text>
        <Text style={styles.entryMeta}>
          {bet.entry_type} · {timeAgo(bet.created_at)}
        </Text>
      </View>

      {/* Right: result + badge */}
      <View style={styles.rightCol}>
        <Text style={[styles.result, { color: resultColor }]}>
          {bet.status === 'pending'
            ? formatCurrency(bet.entry_fee)
            : formatCurrency(bet.net_result, true)}
        </Text>
        <StatusBadge status={bet.status} size="sm" />
      </View>
    </TouchableOpacity>
  );
}

export function BetHistoryList({ bets, isLoading }: BetHistoryListProps) {
  const [expanded, setExpanded] = useState(false);

  if (!isLoading && bets.length === 0) {
    return (
      <EmptyState
        icon="📋"
        title="No bet history"
        subtitle="Settled bets will appear here."
        style={styles.emptyState}
      />
    );
  }

  const visibleBets = expanded ? bets : bets.slice(0, INITIAL_COUNT);
  const hasMore = bets.length > INITIAL_COUNT;

  return (
    <View style={styles.container}>
      {visibleBets.map((bet) => (
        <View key={bet.id}>
          <BetHistoryRow bet={bet} />
          <View style={styles.separator} />
        </View>
      ))}

      {hasMore && (
        <TouchableOpacity
          style={styles.toggleBtn}
          onPress={() => setExpanded(e => !e)}
          activeOpacity={0.75}
        >
          <Text style={styles.toggleText}>
            {expanded
              ? 'Show Less'
              : `View All History (${bets.length - INITIAL_COUNT} more)`}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginHorizontal: SPACING.lg,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    gap: SPACING.sm,
  },
  sportCol: {
    alignItems: 'center',
    width: 36,
  },
  sportEmoji: {
    fontSize: 18,
  },
  date: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  middleCol: {
    flex: 1,
  },
  pickSummary: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    fontWeight: '500',
  },
  entryMeta: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  result: {
    ...TYPOGRAPHY.label,
    fontSize: 13,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginLeft: SPACING.md + 36 + SPACING.sm,
  },
  toggleBtn: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  toggleText: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
    fontSize: 13,
  },
  emptyState: {
    minHeight: 120,
    marginHorizontal: SPACING.lg,
  },
});
