import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { formatCount } from '@/lib/utils';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/constants/theme';
import type { ProfileWithStats } from '@/types/profile';

interface ProfileHeaderProps {
  profile: ProfileWithStats;
  isOwn: boolean;
  isFollowToggling?: boolean;
  onFollowToggle?: () => void;
  onAvatarPress?: () => void;
}

export function ProfileHeader({
  profile,
  isOwn,
  isFollowToggling = false,
  onFollowToggle,
  onAvatarPress,
}: ProfileHeaderProps) {
  return (
    <View style={styles.container}>
      {/* Top row: avatar + action button */}
      <View style={styles.topRow}>
        <TouchableOpacity onPress={onAvatarPress} disabled={!onAvatarPress} activeOpacity={0.8}>
          <Avatar
            uri={profile.avatar_url}
            displayName={profile.display_name}
            size="xl"
            showVerified={profile.is_verified}
          />
          {isOwn && (
            <View style={styles.avatarEditBadge}>
              <Ionicons name="camera-outline" size={14} color="#fff" />
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.actionArea}>
          {isOwn ? (
            <Button
              onPress={() => router.push('/(tabs)/profile/settings')}
              variant="secondary"
              size="sm"
            >
              Edit Profile
            </Button>
          ) : (
            <Button
              onPress={onFollowToggle}
              variant={profile.is_following ? 'ghost' : 'primary'}
              size="sm"
              loading={isFollowToggling}
            >
              {profile.is_following ? 'Following' : 'Follow'}
            </Button>
          )}

          {isOwn && (
            <TouchableOpacity
              style={styles.settingsBtn}
              onPress={() => router.push('/(tabs)/profile/settings')}
            >
              <Ionicons name="settings-outline" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Name + username */}
      <Text style={styles.displayName}>{profile.display_name}</Text>
      <Text style={styles.username}>@{profile.username}</Text>

      {/* Bio */}
      {profile.bio ? (
        <Text style={styles.bio} numberOfLines={3}>{profile.bio}</Text>
      ) : null}

      {/* Follower / following counts */}
      <View style={styles.countsRow}>
        <TouchableOpacity style={styles.countBlock}>
          <Text style={styles.countNumber}>{formatCount(profile.follower_count)}</Text>
          <Text style={styles.countLabel}>Followers</Text>
        </TouchableOpacity>

        <View style={styles.countDivider} />

        <TouchableOpacity style={styles.countBlock}>
          <Text style={styles.countNumber}>{formatCount(profile.following_count)}</Text>
          <Text style={styles.countLabel}>Following</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  actionArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  settingsBtn: {
    padding: SPACING.xs,
  },
  displayName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
  username: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textMuted,
    marginTop: 2,
    marginBottom: SPACING.sm,
  },
  bio: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  countsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  countBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    paddingVertical: SPACING.xs,
    paddingRight: SPACING.md,
  },
  countNumber: {
    ...TYPOGRAPHY.label,
    color: COLORS.text,
    fontSize: 15,
  },
  countLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  countDivider: {
    width: 1,
    height: 14,
    backgroundColor: COLORS.border,
    marginRight: SPACING.md,
  },
});
