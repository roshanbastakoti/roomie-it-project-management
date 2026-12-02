import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, font, radius, space } from '../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/* ---------- Text ---------- */

const textVariants = StyleSheet.create({
  display: { fontFamily: font.bold, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, color: colors.ink },
  title: { fontFamily: font.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: colors.ink },
  heading: { fontFamily: font.semibold, fontSize: 17, lineHeight: 22, color: colors.ink },
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: colors.ink },
  bodyStrong: { fontFamily: font.medium, fontSize: 15, lineHeight: 21, color: colors.ink },
  caption: { fontFamily: font.regular, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
  label: { fontFamily: font.semibold, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
});

type TextVariant = keyof typeof textVariants;

export function AppText({ variant = 'body', style, ...rest }: TextProps & { variant?: TextVariant }) {
  return <Text {...rest} style={[textVariants[variant], style]} />;
}

/* ---------- Layout ---------- */

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  contentStyle,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.screenContent, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screenContent, { flex: 1 }, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  onAdd,
  addLabel,
}: {
  title: string;
  subtitle?: string;
  onAdd?: () => void;
  addLabel?: string;
}) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <AppText variant="title">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" style={{ marginTop: 2 }}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {onAdd ? (
        <Pressable
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel={addLabel ?? 'Add'}
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
        >
          <Ionicons name="add" size={24} color={colors.surface} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children, action, onAction }: { children: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionTitle}>
      <AppText variant="heading">{children}</AppText>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <AppText variant="label" style={{ color: colors.coral }}>
            {action}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ---------- Brand ---------- */

// Coral house-shaped badge: a square body with a rotated-square roof.
export function LogoBadge({ size = 72 }: { size?: number }) {
  const roof = size * 0.72;
  return (
    <View style={{ width: size, height: size, alignItems: 'center' }}>
      <View
        style={{
          position: 'absolute',
          top: size * 0.06,
          width: roof,
          height: roof,
          borderRadius: size * 0.12,
          backgroundColor: colors.coral,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          width: size * 0.82,
          height: size * 0.58,
          borderBottomLeftRadius: size * 0.16,
          borderBottomRightRadius: size * 0.16,
          backgroundColor: colors.coral,
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}
      >
        <View
          style={{
            width: size * 0.2,
            height: size * 0.26,
            borderTopLeftRadius: size * 0.1,
            borderTopRightRadius: size * 0.1,
            backgroundColor: colors.cream,
          }}
        />
      </View>
    </View>
  );
}

const avatarTints = ['#F3C9BD', '#CFE3D8', '#D9D3EC', '#F2DFB8'];

// Colour comes from the name so a housemate looks the same on every screen.
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const tint = avatarTints[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % avatarTints.length];
  const letters = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: tint,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontFamily: font.semibold, fontSize: size * 0.38, color: colors.ink }}>{letters}</Text>
    </View>
  );
}

/* ---------- Controls ---------- */

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'dark' | 'ghost' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const v = buttonVariants[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, v.container, pressed && styles.pressed, disabled && styles.disabled, style]}
    >
      {icon ? <Ionicons name={icon} size={18} color={v.text.color} style={{ marginRight: space.sm }} /> : null}
      <Text style={[styles.buttonText, v.text]}>{label}</Text>
    </Pressable>
  );
}

const buttonVariants = {
  primary: StyleSheet.create({ container: { backgroundColor: colors.coral }, text: { color: colors.surface } }),
  dark: StyleSheet.create({ container: { backgroundColor: colors.ink }, text: { color: colors.cream } }),
  ghost: StyleSheet.create({
    container: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.line },
    text: { color: colors.ink },
  }),
  danger: StyleSheet.create({ container: { backgroundColor: 'transparent' }, text: { color: colors.danger } }),
};

export function Field({ label, error, ...input }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ marginBottom: space.lg }}>
      <AppText variant="label" style={{ marginBottom: 6 }}>
        {label}
      </AppText>
      <TextInput
        placeholderTextColor={colors.inkFaint}
        {...input}
        style={[styles.input, error ? { borderColor: colors.danger } : null, input.style]}
      />
      {error ? (
        <AppText variant="caption" style={{ color: colors.danger, marginTop: 4 }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && { color: colors.surface }]}>{label}</Text>
    </Pressable>
  );
}

export function Checkbox({ checked, onPress, label }: { checked: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={[styles.checkbox, checked && styles.checkboxChecked]}
    >
      {checked ? <Ionicons name="checkmark" size={16} color={colors.surface} /> : null}
    </Pressable>
  );
}

export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={32} color={colors.inkFaint} />
      <AppText variant="heading" style={{ marginTop: space.md }}>
        {title}
      </AppText>
      <AppText variant="caption" style={{ textAlign: 'center', marginTop: 4 }}>
        {body}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  screenContent: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.xxl },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: space.xl },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  sectionTitle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: space.xl,
    marginBottom: space.md,
  },
  button: {
    height: 54,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  buttonText: { fontFamily: font.semibold, fontSize: 16 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },
  input: {
    height: 52,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    fontFamily: font.regular,
    fontSize: 16,
    color: colors.ink,
  },
  chip: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontFamily: font.medium, fontSize: 14, color: colors.ink },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: colors.sage, borderColor: colors.sage },
  empty: { alignItems: 'center', paddingVertical: space.xxl * 1.5, paddingHorizontal: space.xl },
});
