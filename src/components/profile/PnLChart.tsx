import { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import Animated, { useAnimatedProps, useDerivedValue } from 'react-native-reanimated';
import { CartesianChart, Line, Area, useChartPressState } from 'victory-native';
import { TimePeriodTabs } from '@/components/leaderboard/TimePeriodTabs';
import { Skeleton } from '@/components/ui/Skeleton';
import { usePnLChart } from '@/hooks/usePnLChart';
import { COLORS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { CONFIG } from '@/constants/config';
import type { TimePeriod } from '@/constants/config';

// TextInput supports animatedProps.text — standard Reanimated trick for animated strings
const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

const CHART_HEIGHT = 160;

interface PnLChartProps {
  userId: string;
  /** Allows the parent to sync the selected period (e.g. for StatsRow). */
  onPeriodChange?: (period: TimePeriod) => void;
  initialPeriod?: TimePeriod;
}

function formatPnL(value: number): string {
  const abs = Math.abs(value).toFixed(2);
  return value >= 0 ? `+$${abs}` : `-$${abs}`;
}

export function PnLChart({ userId, onPeriodChange, initialPeriod = '7d' }: PnLChartProps) {
  const [period, setPeriod] = useState<TimePeriod>(initialPeriod);
  const { data, isLoading } = usePnLChart(userId, period);
  const { state, isActive } = useChartPressState({ x: 0, y: { y: 0 } });

  const points = data?.points ?? [];
  const totalPnl = data?.summary.totalPnl ?? 0;
  const isPositive = totalPnl >= 0;
  const lineColor = isPositive ? COLORS.success : COLORS.error;
  const areaColor = isPositive ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)';

  // When scrubbing, show the touched y-value; otherwise show the period total
  const displayValue = useDerivedValue(() =>
    isActive.value ? formatPnL(state.y.y.value) : formatPnL(totalPnl)
  );

  const animatedTextProps = useAnimatedProps(() => ({
    text: displayValue.value,
    defaultValue: displayValue.value,
  }));

  const handlePeriodChange = (p: TimePeriod) => {
    setPeriod(p);
    onPeriodChange?.(p);
  };

  return (
    <View style={styles.container}>
      {/* Big P&L number — animates while scrubbing */}
      <View style={styles.pnlRow}>
        <AnimatedTextInput
          animatedProps={animatedTextProps}
          editable={false}
          style={[styles.pnlNumber, { color: lineColor }]}
        />
        <Text style={styles.pnlPeriodLabel}>
          {isActive.value ? '' : period === 'all' ? 'all time' : `past ${period}`}
        </Text>
      </View>

      {/* Period selector */}
      <View style={styles.tabsWrapper}>
        <TimePeriodTabs selected={period} onChange={handlePeriodChange} />
      </View>

      {/* Chart or placeholder */}
      {isLoading ? (
        <Skeleton height={CHART_HEIGHT} borderRadius={0} style={styles.chartSkeleton} />
      ) : points.length < 2 ? (
        <View style={[styles.noData, { height: CHART_HEIGHT }]}>
          <Text style={styles.noDataText}>No data for this period</Text>
        </View>
      ) : (
        <CartesianChart
          data={points}
          xKey="x"
          yKeys={['y']}
          chartPressState={state}
          style={{ height: CHART_HEIGHT }}
          domainPadding={{ top: 20, bottom: 4 }}
        >
          {({ points: chartPoints, chartBounds }) => (
            <>
              <Area
                points={chartPoints.y}
                y0={chartBounds.bottom}
                color={areaColor}
                animate={{ type: 'timing', duration: CONFIG.CHART_ANIMATION_DURATION_MS }}
              />
              <Line
                points={chartPoints.y}
                color={lineColor}
                strokeWidth={2}
                animate={{ type: 'timing', duration: CONFIG.CHART_ANIMATION_DURATION_MS }}
              />
            </>
          )}
        </CartesianChart>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: SPACING.lg,
  },
  pnlRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  pnlNumber: {
    ...TYPOGRAPHY.h1,
    fontSize: 36,
    fontWeight: '700',
    padding: 0,
    minWidth: 120,
  },
  pnlPeriodLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  tabsWrapper: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  chartSkeleton: {
    marginHorizontal: SPACING.lg,
  },
  noData: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
  },
  noDataText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textMuted,
  },
});
