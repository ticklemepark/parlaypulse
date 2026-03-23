import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Link, router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { COLORS, SPACING, TYPOGRAPHY } from '@/constants/theme';

export default function SignupScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (!email || !password || !username || !displayName) {
      Alert.alert('Error', 'All fields are required.');
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      Alert.alert('Invalid Username', 'Username must be 3-20 characters (letters, numbers, underscores only).');
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username, display_name: displayName },
      },
    });
    setLoading(false);

    if (error) {
      Alert.alert('Sign Up Failed', error.message);
    } else if (data.user) {
      // Insert profile row
      const { error: profileError } = await supabase.from('profiles').insert({
        id: data.user.id,
        username,
        display_name: displayName,
      });
      if (profileError) {
        Alert.alert('Profile Error', profileError.message);
      } else {
        router.replace('/(tabs)/feed');
      }
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Text style={styles.logo}>ParlayPulse</Text>
        <Text style={styles.tagline}>Create your account</Text>

        {[
          { placeholder: 'Display Name', value: displayName, onChange: setDisplayName, autoCapitalize: 'words' as const },
          { placeholder: 'Username', value: username, onChange: setUsername, autoCapitalize: 'none' as const },
          { placeholder: 'Email', value: email, onChange: setEmail, autoCapitalize: 'none' as const, keyboardType: 'email-address' as const },
        ].map((field) => (
          <TextInput
            key={field.placeholder}
            style={styles.input}
            placeholder={field.placeholder}
            placeholderTextColor={COLORS.textMuted}
            value={field.value}
            onChangeText={field.onChange}
            autoCapitalize={field.autoCapitalize}
            keyboardType={field.keyboardType}
          />
        ))}
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={COLORS.textMuted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSignup}
          disabled={loading}
        >
          <Text style={styles.buttonText}>{loading ? 'Creating account...' : 'Create Account'}</Text>
        </TouchableOpacity>

        <Link href="/(auth)/login" style={styles.linkRow}>
          <Text style={styles.linkText}>Already have an account? <Text style={styles.linkHighlight}>Sign In</Text></Text>
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  inner: { flexGrow: 1, justifyContent: 'center', padding: SPACING.xl },
  logo: { ...TYPOGRAPHY.h1, color: COLORS.primary, textAlign: 'center', marginBottom: SPACING.xs },
  tagline: { ...TYPOGRAPHY.body, color: COLORS.textMuted, textAlign: 'center', marginBottom: SPACING.xxl },
  input: {
    backgroundColor: COLORS.surface,
    color: COLORS.text,
    borderRadius: 8,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    fontSize: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  linkRow: { marginTop: SPACING.lg },
  linkText: { color: COLORS.textMuted, textAlign: 'center' },
  linkHighlight: { color: COLORS.primary, fontWeight: '600' },
});
