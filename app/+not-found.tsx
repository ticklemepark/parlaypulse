import { Ionicons } from '@expo/vector-icons';
import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

const COLORS = {
  background: '#0f0f13',
  surface: '#1a1a24',
  primary: '#6366f1',
  textPrimary: '#f1f5f9',
  textSecondary: '#64748b',
};

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not Found', headerStyle: { backgroundColor: COLORS.background }, headerTintColor: COLORS.textPrimary }} />
      <View style={styles.container}>
        <Ionicons name="telescope-outline" size={72} color={COLORS.textSecondary} />
        <Text style={styles.title}>Page Not Found</Text>
        <Text style={styles.subtitle}>The screen you're looking for doesn't exist or has moved.</Text>
        <Link href="/(tabs)/feed" style={styles.link}>
          <Text style={styles.linkText}>Back to Feed</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 8,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  link: {
    marginTop: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  linkText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});
