import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, Field, LogoBadge, Screen } from '../components/ui';
import { useHouse } from '../store/house-store';
import { colors, space } from '../theme';

export default function LoginScreen() {
  const { signIn } = useHouse();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onLogin = async () => {
    if (!email.includes('@')) return setError('Enter the email you signed up with');
    if (!password) return setError('Enter your password');
    setBusy(true);
    try {
      const user = await signIn(email, password);
      router.replace(user.houseId ? '/home' : '/house-setup');
    } catch (e) {
      setError((e as Error).message);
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

        <LogoBadge size={48} />
        <AppText variant="title" style={styles.title}>
          Welcome back
        </AppText>
        <AppText variant="body" style={styles.subtitle}>
          Log in to see what’s happening at home.
        </AppText>

        <Field
          label="Email"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            setError('');
          }}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            setError('');
          }}
          placeholder="Your password"
          secureTextEntry
          autoComplete="password"
          error={error}
        />

        <AppText variant="label" style={styles.forgot}>
          Forgot password?
        </AppText>

        <Button label={busy ? 'Logging in…' : 'Log in'} onPress={onLogin} disabled={busy} />

        <View style={styles.switchRow}>
          <AppText variant="caption">New to Roomie? </AppText>
          <Pressable onPress={() => router.replace('/signup')} hitSlop={8}>
            <AppText variant="label" style={{ color: colors.coral }}>
              Create an account
            </AppText>
          </Pressable>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  back: { marginLeft: -6, marginBottom: space.xl, alignSelf: 'flex-start' },
  title: { marginTop: space.xl },
  subtitle: { color: colors.inkSoft, marginTop: space.xs, marginBottom: space.xxl },
  forgot: { alignSelf: 'flex-end', marginTop: -space.xs, marginBottom: space.xl, color: colors.ink },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: space.xl },
});
