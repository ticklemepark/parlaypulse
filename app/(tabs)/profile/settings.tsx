import { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Switch,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { useAuth } from '@/hooks/useAuth';
import { useProfile, useUpdateProfile } from '@/hooks/useProfile';
import { COLORS, SPACING, TYPOGRAPHY, RADIUS } from '@/constants/theme';

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

function SettingsRow({
  icon,
  label,
  onPress,
  danger,
  right,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress?: () => void;
  danger?: boolean;
  right?: React.ReactNode;
}) {
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress && !right}
    >
      <Ionicons name={icon} size={20} color={danger ? COLORS.error : COLORS.textSecondary} />
      <Text style={[styles.rowLabel, danger && styles.dangerLabel]}>{label}</Text>
      {right ?? (
        onPress ? <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} /> : null
      )}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const { userId, signOut } = useAuth();
  const profileQuery = useProfile(userId);
  const updateProfile = useUpdateProfile();

  const profile = profileQuery.data;

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [isPublic, setIsPublic] = useState(profile?.is_public ?? true);
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveProfile = useCallback(async () => {
    setIsSaving(true);
    try {
      await updateProfile.mutateAsync({
        display_name: displayName.trim(),
        bio: bio.trim() || null,
        is_public: isPublic,
      });
      Alert.alert('Saved', 'Profile updated successfully.');
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'Could not save profile.');
    } finally {
      setIsSaving(false);
    }
  }, [displayName, bio, isPublic, updateProfile]);

  const handleSignOut = useCallback(() => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  }, [signOut]);

  const handleDeleteAccount = useCallback(() => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all your bets. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Are you absolutely sure?',
              'Type DELETE in the next step to confirm. (Feature coming soon — contact support for now.)',
              [{ text: 'OK' }]
            );
          },
        },
      ]
    );
  }, []);

  return (
    <ErrorBoundary>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Edit Profile */}
        <SectionHeader title="Profile" />
        <View style={styles.card}>
          <Input
            label="Display Name"
            value={displayName}
            onChangeText={setDisplayName}
            maxLength={50}
            containerStyle={styles.inputContainer}
          />
          <Input
            label="Bio"
            value={bio}
            onChangeText={setBio}
            maxLength={160}
            multiline
            numberOfLines={3}
            hint="Max 160 characters"
            containerStyle={styles.inputContainer}
          />
          <Button
            onPress={handleSaveProfile}
            loading={isSaving}
            fullWidth
          >
            Save Changes
          </Button>
        </View>

        {/* Privacy */}
        <SectionHeader title="Privacy" />
        <View style={styles.card}>
          <SettingsRow
            icon="eye-outline"
            label="Public Profile"
            right={
              <Switch
                value={isPublic}
                onValueChange={setIsPublic}
                trackColor={{ false: COLORS.surfaceElevated, true: COLORS.primary }}
                thumbColor="#fff"
              />
            }
          />
        </View>

        {/* Notifications (placeholder) */}
        <SectionHeader title="Notifications" />
        <View style={styles.card}>
          <SettingsRow icon="notifications-outline" label="New Follower" right={
            <Switch value={true} trackColor={{ false: COLORS.surfaceElevated, true: COLORS.primary }} thumbColor="#fff" />
          } />
          <View style={styles.rowDivider} />
          <SettingsRow icon="trophy-outline" label="Bet Settled" right={
            <Switch value={true} trackColor={{ false: COLORS.surfaceElevated, true: COLORS.primary }} thumbColor="#fff" />
          } />
          <View style={styles.rowDivider} />
          <SettingsRow icon="flame-outline" label="Trending Picks" right={
            <Switch value={false} trackColor={{ false: COLORS.surfaceElevated, true: COLORS.primary }} thumbColor="#fff" />
          } />
        </View>

        {/* Account */}
        <SectionHeader title="Account" />
        <View style={styles.card}>
          <SettingsRow
            icon="log-out-outline"
            label="Sign Out"
            onPress={handleSignOut}
          />
          <View style={styles.rowDivider} />
          <SettingsRow
            icon="trash-outline"
            label="Delete Account"
            onPress={handleDeleteAccount}
            danger
          />
        </View>

        <Text style={styles.version}>ParlayPulse v0.1.0</Text>
      </ScrollView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  sectionHeader: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: SPACING.sm,
    marginTop: SPACING.lg,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  inputContainer: {
    marginBottom: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  rowLabel: {
    ...TYPOGRAPHY.body,
    color: COLORS.text,
    flex: 1,
  },
  dangerLabel: {
    color: COLORS.error,
  },
  rowDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: -SPACING.lg,
  },
  version: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.xl,
  },
});
