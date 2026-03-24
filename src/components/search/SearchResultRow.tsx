import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { COLORS, SPACING, TYPOGRAPHY } from '@/constants/theme';

export interface SearchUser {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  is_verified: boolean;
}

interface SearchResultRowProps {
  user: SearchUser;
  isFollowing: boolean;
  isSelf: boolean;
  onFollowToggle: (userId: string, isFollowing: boolean) => void;
  isToggling?: boolean;
}

export function SearchResultRow({
  user,
  isFollowing,
  isSelf,
  onFollowToggle,
  isToggling = false,
}: SearchResultRowProps) {
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={() => router.push(`/user/${user.id}`)}
      activeOpacity={0.75}
    >
      <Avatar
        uri={user.avatar_url}
        displayName={user.display_name}
        size="md"
        showVerified={user.is_verified}
      />

      <View style={styles.nameBlock}>
        <Text style={styles.displayName} numberOfLines={1}>
          {user.display_name}
        </Text>
        <Text style={styles.username} numberOfLines={1}>
          @{user.username}
        </Text>
      </View>

      {!isSelf && (
        <Button
          onPress={() => onFollowToggle(user.id, isFollowing)}
          variant={isFollowing ? 'ghost' : 'primary'}
          size="sm"
          loading={isToggling}
          style={styles.followBtn}
        >
          {isFollowing ? 'Following' : 'Follow'}
        </Button>
      )}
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
  nameBlock: {
    flex: 1,
  },
  displayName: {
    ...TYPOGRAPHY.label,
    color: COLORS.text,
  },
  username: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  followBtn: {
    minWidth: 88,
  },
});
