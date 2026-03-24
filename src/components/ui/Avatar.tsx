import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '@/constants/theme';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  uri?: string | null;
  displayName?: string;
  size?: AvatarSize;
  showVerified?: boolean;
  style?: ViewStyle;
}

const SIZE_MAP: Record<AvatarSize, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 80,
};

const FONT_SIZE_MAP: Record<AvatarSize, number> = {
  xs: 10,
  sm: 13,
  md: 16,
  lg: 22,
  xl: 32,
};

const BADGE_SIZE_MAP: Record<AvatarSize, number> = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 18,
  xl: 22,
};

function getInitials(displayName?: string): string {
  if (!displayName) return '?';
  const parts = displayName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({ uri, displayName, size = 'md', showVerified = false, style }: AvatarProps) {
  const px = SIZE_MAP[size];
  const badgePx = BADGE_SIZE_MAP[size];

  return (
    <View style={[styles.wrapper, style]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={[styles.image, { width: px, height: px, borderRadius: px / 2 }]}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <View
          style={[
            styles.fallback,
            { width: px, height: px, borderRadius: px / 2 },
          ]}
        >
          <Text style={[styles.initials, { fontSize: FONT_SIZE_MAP[size] }]}>
            {getInitials(displayName)}
          </Text>
        </View>
      )}
      {showVerified && (
        <View style={[styles.badge, { width: badgePx, height: badgePx, borderRadius: badgePx / 2 }]}>
          <Ionicons name="checkmark" size={badgePx * 0.65} color="#fff" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  image: {
    backgroundColor: COLORS.surfaceElevated,
  },
  fallback: {
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#fff',
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.surface,
  },
});
