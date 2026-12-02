import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Image, Linking, Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, space } from '../theme';
import { AppText } from './ui';

// Keep the photo sharp here: lib/receipt.ts shrinks it once, just before upload.
const pickerOptions: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9, exif: false };

export function ReceiptPicker({
  uri,
  onChange,
  error,
}: {
  uri: string | null;
  onChange: (uri: string) => void;
  error?: string;
}) {
  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Camera access needed', 'Allow Roomie to use the camera so you can photograph receipts.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    const result = await ImagePicker.launchCameraAsync(pickerOptions);
    if (!result.canceled) onChange(result.assets[0].uri);
  };

  const chooseFromLibrary = async () => {
    const result = await ImagePicker.launchImageLibraryAsync(pickerOptions);
    if (!result.canceled) onChange(result.assets[0].uri);
  };

  if (uri) {
    return (
      <View style={styles.previewWrap}>
        <Image source={{ uri }} style={styles.preview} resizeMode="cover" accessibilityLabel="Receipt photo" />
        <Pressable onPress={takePhoto} style={styles.retake} accessibilityRole="button">
          <Ionicons name="camera-reverse-outline" size={16} color={colors.surface} />
          <AppText variant="label" style={{ color: colors.surface }}>
            Retake
          </AppText>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ marginBottom: space.xl }}>
      <Pressable
        onPress={takePhoto}
        accessibilityRole="button"
        style={({ pressed }) => [styles.empty, error ? { borderColor: colors.danger } : null, pressed && { backgroundColor: colors.sand }]}
      >
        <View style={styles.cameraIcon}>
          <Ionicons name="camera" size={26} color={colors.surface} />
        </View>
        <AppText variant="heading" style={{ marginTop: space.md }}>
          Snap the receipt
        </AppText>
        <AppText variant="caption">Your housemates can see it next to the expense</AppText>
      </Pressable>
      <Pressable onPress={chooseFromLibrary} hitSlop={8} style={{ alignSelf: 'center', marginTop: space.md }}>
        <AppText variant="label" style={{ color: colors.coral }}>
          Choose from photos instead
        </AppText>
      </Pressable>
      {error ? (
        <AppText variant="caption" style={{ color: colors.danger, textAlign: 'center', marginTop: space.xs }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    paddingVertical: space.xl,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.inkFaint,
    backgroundColor: colors.surface,
  },
  cameraIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewWrap: { marginBottom: space.xl },
  preview: { width: '100%', height: 220, borderRadius: radius.lg, backgroundColor: colors.sand },
  retake: {
    position: 'absolute',
    right: space.md,
    bottom: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(30,42,57,0.85)',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
  },
});
