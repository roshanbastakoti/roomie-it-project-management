import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, space } from '../theme';
import { AppText, Button } from './ui';

// Shared shell for the add/edit modals: Cancel + title on top, Save (and Delete when editing) below.
export function FormSheet({
  title,
  children,
  onSave,
  saveLabel = 'Save',
  onDelete,
  deleteWhat,
  afterDelete = () => router.back(),
  saving = false,
  savingLabel = 'Saving…',
}: {
  title: string;
  children: ReactNode;
  onSave: () => void;
  saveLabel?: string;
  onDelete?: () => void;
  deleteWhat?: string;
  afterDelete?: () => void;
  saving?: boolean; // a slow save (like a photo upload) is running: block a second tap
  savingLabel?: string;
}) {
  const confirmDelete = () => {
    if (!onDelete) return;
    Alert.alert(`Delete ${deleteWhat ?? 'this'}?`, 'Your housemates will no longer see it.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          onDelete();
          afterDelete();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <View style={styles.bar}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.barSide}>
          <AppText variant="body" style={{ color: colors.inkSoft }}>
            Cancel
          </AppText>
        </Pressable>
        <AppText variant="heading">{title}</AppText>
        <View style={styles.barSide} />
      </View>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        <View style={styles.footer}>
          <Button label={saving ? savingLabel : saveLabel} onPress={onSave} disabled={saving} />
          {onDelete ? <Button label={`Delete ${deleteWhat ?? ''}`.trim()} variant="danger" onPress={confirmDelete} disabled={saving} /> : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function FieldLabel({ children }: { children: string }) {
  return (
    <AppText variant="label" style={{ marginBottom: space.sm }}>
      {children}
    </AppText>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.chips}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingVertical: space.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  barSide: { width: 64 },
  body: { padding: space.xl },
  footer: { paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.sm, gap: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.xl },
});
