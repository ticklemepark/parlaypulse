import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, SPACING, RADIUS } from '@/constants/theme';
import type { BetStatus } from '@/types/bet';

type BadgeVariant = 'success' | 'error' | 'warning' | 'neutral' | 'primary';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

const STATUS_VARIANT_MAP: Record<BetStatus, BadgeVariant> = {
  won: 'success',
  lost: 'error',
  pending: 'warning',
  push: 'neutral',
  void: 'neutral',
};

export function Badge({ label, variant = 'neutral', size = 'md', style }: BadgeProps) {
  return (
    <View style={[styles.base, styles[variant], size === 'sm' && styles.sm, style]}>
      <Text style={[styles.text, textStyles[variant], size === 'sm' && styles.textSm]}>
        {label}
      </Text>
    </View>
  );
}

/** Convenience wrapper that maps BetStatus directly to a Badge. */
export function StatusBadge({ status, size }: { status: BetStatus; size?: 'sm' | 'md' }) {
  const labels: Record<BetStatus, string> = {
    won: 'Won',
    lost: 'Lost',
    pending: 'Pending',
    push: 'Push',
    void: 'Void',
  };
  return <Badge label={labels[status]} variant={STATUS_VARIANT_MAP[status]} size={size} />;
}

/** Verified checkmark badge for usernames. */
export function VerifiedBadge({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return <Badge label="✓" variant="primary" size={size} />;
}

const BG: Record<BadgeVariant, string> = {
  success: 'rgba(34,197,94,0.15)',
  error: 'rgba(239,68,68,0.15)',
  warning: 'rgba(245,158,11,0.15)',
  neutral: 'rgba(100,116,139,0.2)',
  primary: 'rgba(99,102,241,0.15)',
};

const FG: Record<BadgeVariant, string> = {
  success: COLORS.success,
  error: COLORS.error,
  warning: COLORS.warning,
  neutral: COLORS.textSecondary,
  primary: COLORS.primary,
};

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  sm: {
    paddingHorizontal: SPACING.xs + 2,
    paddingVertical: 1,
  },
  success: { backgroundColor: BG.success },
  error: { backgroundColor: BG.error },
  warning: { backgroundColor: BG.warning },
  neutral: { backgroundColor: BG.neutral },
  primary: { backgroundColor: BG.primary },
  text: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  textSm: {
    fontSize: 10,
  },
});

const textStyles = StyleSheet.create<Record<BadgeVariant, object>>({
  success: { color: FG.success },
  error: { color: FG.error },
  warning: { color: FG.warning },
  neutral: { color: FG.neutral },
  primary: { color: FG.primary },
});
