import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ComponentProps } from 'react';
import { KeyboardAvoidingView, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, Field, Screen } from '../components/ui';
import { firstName, useHouse } from '../store/house-store';
import { colors, radius, space } from '../theme';

type Mode = 'create' | 'join';

export default function HouseSetupScreen() {
  const { currentUser, createHouse, joinHouse } = useHouse();
  const [mode, setMode] = useState<Mode>('create');
  const [houseName, setHouseName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onContinue = async () => {
    if (mode === 'create' && !houseName.trim()) return setError('Give your house a name');
    if (mode === 'join' && code.trim().length !== 6) return setError('Invite codes are 6 characters');
    setBusy(true);
    try {
      if (mode === 'create') await createHouse(houseName);
      else if (!(await joinHouse(code))) return setError("That code doesn't match a house. Check with your housemate.");
      router.replace('/home');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const choose = (next: Mode) => {
    setMode(next);
    setError('');
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Screen contentStyle={{ paddingTop: space.xxl }}>
        <AppText variant="title">
          {currentUser ? `Hi ${firstName(currentUser.name)}, where do you live?` : 'Set up your house'}
        </AppText>
        <AppText variant="body" style={styles.subtitle}>
          Everything in Roomie is shared with the people in your house.
        </AppText>

        <Option
          icon="home-outline"
          title="Create a new house"
          body="You'll be the house admin: you manage chores and housemates, and get a code to invite people."
          selected={mode === 'create'}
          onPress={() => choose('create')}
        />
        <Option
          icon="key-outline"
          title="Join a house"
          body="A housemate already set it up and sent you a 6-letter code."
          selected={mode === 'join'}
          onPress={() => choose('join')}
        />

        <View style={{ marginTop: space.xl }}>
          {mode === 'create' ? (
            <Field
              label="House name"
              value={houseName}
              onChangeText={(t) => {
                setHouseName(t);
                setError('');
              }}
              placeholder="e.g. RoshanHome"
              error={error}
            />
          ) : (
            <Field
              label="Invite code"
              value={code}
              onChangeText={(t) => {
                setCode(t.toUpperCase());
                setError('');
              }}
              placeholder="e.g. RSH482"
              autoCapitalize="characters"
              maxLength={6}
              style={{ letterSpacing: 4 }}
              error={error}
            />
          )}
        </View>

        <Button
          label={busy ? 'One moment…' : mode === 'create' ? 'Create house' : 'Join house'}
          onPress={onContinue}
          disabled={busy}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

function Option({
  icon,
  title,
  body,
  selected,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  body: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <View style={[styles.optionIcon, selected && { backgroundColor: colors.coral }]}>
        <Ionicons name={icon} size={22} color={selected ? colors.surface : colors.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="heading">{title}</AppText>
        <AppText variant="caption" style={{ marginTop: 2 }}>
          {body}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  subtitle: { color: colors.inkSoft, marginTop: space.xs, marginBottom: space.xl },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    marginBottom: space.md,
  },
  optionSelected: { borderColor: colors.coral, backgroundColor: colors.coralSoft },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
