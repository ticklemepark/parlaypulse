import { useLocalSearchParams } from 'expo-router';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, TYPOGRAPHY } from '@/constants/theme';

export default function BetDetailScreen() {
  const { betId } = useLocalSearchParams<{ betId: string }>();
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Bet {betId} detail coming in Period 4</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  text: { ...TYPOGRAPHY.body, color: COLORS.textMuted },
});
