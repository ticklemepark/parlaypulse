import { View, Text, StyleSheet } from 'react-native';
import { formatCurrency, formatWinRate, formatROI } from '@/lib/utils';
import { COLORS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import type { LeaderboardEntry } from '@/types/leaderboard';
import type { TimePeriod } from '@/constants/config';

interface StatsRowProps {
  entry: LeaderboardEntry;
  period: TimePeriod;
  totalWagered: number;
}

interface StatCellProps {
  label: string;
  value: string;
  valueColor?: string;
}

function StatCell({ label, value, valueColor }: StatCellProps) {
  return (
    <View style={styles.cell}>
      <Text style={[styles.value, valueColor ? { color: valueColor } : undefined]}>
        {value}
      </Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

function getPeriodStats(entry: LeaderboardEntry, period: TimePeriod) {
  switch (period) {
    case '24h': return { wins: entry.wins_24h, total: entry.total_24h };
    case '7d':  return { wins: entry.wins_7d,  total: entry.total_7d  };
    case '30d': return { wins: entry.wins_30d, total: entry.total_30d };
    case 'all': return { wins: entry.wins_all, total: entry.total_all };
  }
}

export function StatsRow({ entry, period, totalWagered }: StatsRowProps) {
  const { wins, total } = getPeriodStats(entry, period);

  const profit = (() => {
    switch (period) {
      case '24h': return entry.profit_24h;
      case '7d':  return entry.profit_7d;
      case '30d': return entry.profit_30d;
      case 'all': return entry.profit_all;
    }
  })();

  const roi = formatROI(profit, totalWagered);
  const roiIsPositive = !roi.startsWith('-');

  return (
    <View style={styles.container}>
      <StatCell
        label="Win Rate"
        value={formatWinRate(wins, total)}
        valueColor={wins > 0 ? COLORS.success : undefined}
      />
      <View style={styles.divider} />
      <StatCell
        label="Total Bets"
        value={String(total)}
      />
      <View style={styles.divider} />
      <StatCell
        label="ROI"
        value={roi}
        valueColor={roiIsPositive ? COLORS.success : COLORS.error}
      />
      <View style={styles.divider} />
      <StatCell
        label="Wagered"
        value={formatCurrency(totalWagered)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  cell: {
    flex: 1,
    alignItems: 'center',
  },
  value: {
    ...TYPOGRAPHY.label,
    fontSize: 15,
    color: COLORS.text,
  },
  label: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
  },
});
