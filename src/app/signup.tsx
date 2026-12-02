import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, Field, Screen } from '../components/ui';
import { useHouse } from '../store/house-store';
import { colors, space } from '../theme';

export default function SignUpScreen() {
  const { signUp } = useHouse();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});

  const [busy, setBusy] = useState(false);

  const onCreate = async () => {
    const next = {
      name: name.trim() ? undefined : 'Tell your housemates who you are',
      email: email.includes('@') ? undefined : 'Enter a valid email',
      password: password.length >= 6 ? undefined : 'Use at least 6 characters',
    };
    setErrors(next);
    if (next.name || next.email || next.password) return;
    setBusy(true);
    try {
      await signUp(name, email, password);
      router.replace('/house-setup');
    } catch (e) {
      const message = (e as Error).message;
      setErrors(message.includes('6 characters') ? { password: message } : { email: message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Screen>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={26} color={colors.ink} />
        </Pressable>

        <AppText variant="title">Create your account</AppText>
        <AppText variant="body" style={styles.subtitle}>
          Takes a minute. You’ll set up or join your house next.
        </AppText>

        <Field label="Full name" value={name} onChangeText={setName} placeholder="e.g. Priya Sharma" autoComplete="name" error={errors.name} />
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          error={errors.email}
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="At least 6 characters"
          secureTextEntry
          autoComplete="new-password"
          error={errors.password}
        />

        <Button
          label={busy ? 'Creating account…' : 'Create account'}
          onPress={onCreate}
          disabled={busy}
          style={{ marginTop: space.sm }}
        />

        <View style={styles.switchRow}>
          <AppText variant="caption">Already on Roomie? </AppText>
          <Pressable onPress={() => router.replace('/login')} hitSlop={8}>
            <AppText variant="label" style={{ color: colors.coral }}>
              Log in
            </AppText>
          </Pressable>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  back: { marginLeft: -6, marginBottom: space.xl, alignSelf: 'flex-start' },
  subtitle: { color: colors.inkSoft, marginTop: space.xs, marginBottom: space.xxl },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: space.xl },
});
