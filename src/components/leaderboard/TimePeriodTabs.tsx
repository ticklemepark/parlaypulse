import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADIUS, TYPOGRAPHY } from '@/constants/theme';
import { TIME_PERIOD_LABELS } from '@/constants/config';
import type { TimePeriod } from '@/constants/config';

const PERIODS: TimePeriod[] = ['24h', '7d', '30d', 'all'];

interface TimePeriodTabsProps {
  selected: TimePeriod;
  onChange: (period: TimePeriod) => void;
}

export function TimePeriodTabs({ selected, onChange }: TimePeriodTabsProps) {
  return (
    <View style={styles.container}>
      {PERIODS.map((period) => {
        const isActive = period === selected;
        return (
          <TouchableOpacity
            key={period}
            onPress={() => onChange(period)}
            activeOpacity={0.75}
            style={[styles.tab, isActive && styles.tabActive]}
          >
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {TIME_PERIOD_LABELS[period]}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 3,
    gap: 2,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.xs + 1,
    alignItems: 'center',
    borderRadius: RADIUS.md,
  },
  tabActive: {
    backgroundColor: COLORS.primary,
  },
  label: {
    ...TYPOGRAPHY.label,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  labelActive: {
    color: '#fff',
  },
});
