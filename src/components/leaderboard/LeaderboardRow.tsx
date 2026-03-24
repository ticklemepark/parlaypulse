import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Avatar } from '@/components/ui/Avatar';
import { formatCurrency, formatWinRate } from '@/lib/utils';
import { COLORS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import type { LeaderboardEntry } from '@/types/leaderboard';
import type { TimePeriod } from '@/constants/config';

interface LeaderboardRowProps {
  entry: LeaderboardEntry;
  rank: number;
  period: TimePeriod;
}

const RANK_MEDALS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };

function getPeriodStats(entry: LeaderboardEntry, period: TimePeriod) {
  switch (period) {
    case '24h': return { profit: entry.profit_24h, wins: entry.wins_24h, total: entry.total_24h };
    case '7d':  return { profit: entry.profit_7d,  wins: entry.wins_7d,  total: entry.total_7d  };
    case '30d': return { profit: entry.profit_30d, wins: entry.wins_30d, total: entry.total_30d };
    case 'all': return { profit: entry.profit_all, wins: entry.wins_all, total: entry.total_all };
  }
}

export function LeaderboardRow({ entry, rank, period }: LeaderboardRowProps) {
  const { profit, wins, total } = getPeriodStats(entry, period);
  const isPositive = profit >= 0;
  const medal = RANK_MEDALS[rank];

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={() => router.push(`/user/${entry.user_id}`)}
      activeOpacity={0.75}
    >
      {/* Rank */}
      <View style={styles.rankCell}>
        {medal ? (
          <Text style={styles.medal}>{medal}</Text>
        ) : (
          <Text style={styles.rank}>{rank}</Text>
        )}
      </View>

      {/* Avatar */}
      <Avatar
        uri={entry.avatar_url}
        displayName={entry.display_name}
        size="sm"
        showVerified={entry.is_verified}
      />

      {/* Name / username */}
      <View style={styles.nameCell}>
        <Text style={styles.displayName} numberOfLines={1}>
          {entry.display_name}
        </Text>
        <Text style={styles.username} numberOfLines={1}>
          @{entry.username}
        </Text>
      </View>

      {/* Stats */}
      <View style={styles.statsCell}>
        <Text style={[styles.profit, { color: isPositive ? COLORS.success : COLORS.error }]}>
          {formatCurrency(profit, true)}
        </Text>
        <Text style={styles.winRate}>
          {formatWinRate(wins, total)} · {total}W
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    gap: SPACING.sm,
  },
  rankCell: {
    width: 28,
    alignItems: 'center',
  },
  rank: {
    ...TYPOGRAPHY.label,
    color: COLORS.textMuted,
    fontSize: 13,
  },
  medal: {
    fontSize: 18,
  },
  nameCell: {
    flex: 1,
    marginLeft: 2,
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
  statsCell: {
    alignItems: 'flex-end',
  },
  profit: {
    ...TYPOGRAPHY.label,
    fontSize: 14,
  },
  winRate: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 1,
  },
});
