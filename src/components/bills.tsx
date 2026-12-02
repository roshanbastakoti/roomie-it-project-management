import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { billShareCents, categoryInfo, isOverdue, isSettled, outstandingCents, shareStatus, stillOwing } from '../store/bills';
import { addDays, addMonths, formatCents, formatDue, formatLongDate, formatMoney } from '../store/dates';
import { firstName, useHouse } from '../store/house-store';
import type { Bill, BillCategory } from '../store/types';
import { colors, font, radius, space } from '../theme';
import { AppText, Card } from './ui';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function CategoryIcon({ category, size = 40 }: { category: BillCategory; size?: number }) {
  return (
    <View style={[styles.icon, { width: size, height: size, borderRadius: size / 4 }]}>
      <Ionicons name={categoryInfo(category).icon as IconName} size={size * 0.48} color={colors.coral} />
    </View>
  );
}

// One bill in a list: what it is, who paid, and where *I* stand on it.
export function BillRow({ bill }: { bill: Bill }) {
  const { currentUser, memberName } = useHouse();
  if (!currentUser) return null;

  const me = currentUser.id;
  const status = shareStatus(bill, me);
  const share = billShareCents(bill);
  const payer = bill.paidBy === me ? 'You' : firstName(memberName(bill.paidBy));
  const overdue = isOverdue(bill);

  let text = 'not in this bill';
  let color: string = colors.inkFaint;
  if (status === 'payer') {
    const left = outstandingCents(bill);
    text = left ? `owed ${formatCents(left)}` : 'all paid back';
    color = left ? colors.sage : colors.inkFaint;
  } else if (status === 'owes') {
    text = `you owe ${formatCents(share)}`;
    color = colors.coral;
  } else if (status === 'pending') {
    text = 'waiting for confirmation';
    color = colors.inkSoft;
  } else if (status === 'paid') {
    text = 'your share is paid';
    color = colors.sage;
  }

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/bill/[id]', params: { id: bill.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${bill.title}, ${formatMoney(bill.amount)}, ${text}`}
    >
      <CategoryIcon category={bill.category} />
      <View style={{ flex: 1 }}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {bill.title}
        </AppText>
        <AppText variant="caption" numberOfLines={1}>
          {payer} paid ·{' '}
          {isSettled(bill) ? (
            'Settled'
          ) : (
            <AppText variant="caption" style={overdue && { color: colors.danger, fontFamily: font.semibold }}>
              {overdue ? 'Overdue' : `Due ${formatDue(bill.dueDate)}`}
            </AppText>
          )}
        </AppText>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <AppText variant="bodyStrong">{formatMoney(bill.amount)}</AppText>
        <AppText variant="caption" style={{ color }}>
          {text}
        </AppText>
      </View>
    </Pressable>
  );
}

// For the payer: "Mek says they paid their $40.00 share of Electricity". Check the bank, then confirm.
export function ShareConfirmCard({ bill, userId }: { bill: Bill; userId: string }) {
  const { memberName, confirmShare, rejectShare } = useHouse();
  const who = firstName(memberName(userId));
  return (
    <Card style={styles.confirm}>
      <AppText variant="bodyStrong">
        {who} says they paid their {formatCents(billShareCents(bill))} share of {bill.title}
      </AppText>
      <AppText variant="caption">Check your bank account, then confirm it arrived.</AppText>
      <View style={styles.confirmActions}>
        <SmallButton label="Not yet" variant="ghost" onPress={() => rejectShare(bill.id, userId)} />
        <SmallButton label="Got it" variant="sage" onPress={() => confirmShare(bill.id, userId)} />
      </View>
    </Card>
  );
}

export function SmallButton({
  label,
  onPress,
  variant = 'coral',
}: {
  label: string;
  onPress: () => void;
  variant?: 'coral' | 'sage' | 'ghost';
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      style={({ pressed }) => [styles.smallButton, styles[variant], pressed && { opacity: 0.8 }]}
    >
      <AppText variant="label" style={{ color: variant === 'ghost' ? colors.ink : colors.surface }}>
        {label}
      </AppText>
    </Pressable>
  );
}

// A date picker made from plain buttons, so it works in Expo Go with no extra native module:
// « and » move a month, ‹ and › move a day. Quick picks sit underneath.
export function DateField({
  label,
  value,
  onChange,
  quickPicks,
  error,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  quickPicks: { label: string; iso: string }[];
  error?: string;
}) {
  const step = (icon: IconName, a11y: string, next: string) => (
    <Pressable onPress={() => onChange(next)} hitSlop={6} style={styles.stepButton} accessibilityRole="button" accessibilityLabel={a11y}>
      <Ionicons name={icon} size={18} color={colors.ink} />
    </Pressable>
  );
  return (
    <View style={{ marginBottom: space.lg }}>
      <AppText variant="label" style={{ marginBottom: 6 }}>
        {label}
      </AppText>
      <View style={[styles.dateBox, error ? { borderColor: colors.danger } : null]}>
        {step('play-back-outline', `${label}: previous month`, addMonths(value, -1))}
        {step('chevron-back', `${label}: previous day`, addDays(value, -1))}
        <AppText variant="bodyStrong" style={{ flex: 1, textAlign: 'center' }} accessibilityLiveRegion="polite">
          {formatLongDate(value)}
        </AppText>
        {step('chevron-forward', `${label}: next day`, addDays(value, 1))}
        {step('play-forward-outline', `${label}: next month`, addMonths(value, 1))}
      </View>
      <View style={styles.quickRow}>
        {quickPicks.map((q) => (
          <Pressable
            key={q.label}
            onPress={() => onChange(q.iso)}
            style={[styles.quick, value === q.iso && styles.quickOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: value === q.iso }}
          >
            <AppText variant="caption" style={{ color: value === q.iso ? colors.surface : colors.ink }}>
              {q.label}
            </AppText>
          </Pressable>
        ))}
      </View>
      {error ? (
        <AppText variant="caption" style={{ color: colors.danger, marginTop: 4 }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

// "2 of 3 paid" progress line used on the detail screen.
export function SharesProgress({ bill }: { bill: Bill }) {
  const others = bill.splitBetween.filter((id) => id !== bill.paidBy);
  const done = others.length - stillOwing(bill).length;
  const pct = others.length ? done / others.length : 1;
  return (
    <View style={{ marginTop: space.sm }}>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.round(pct * 100)}%` }]} />
      </View>
      <AppText variant="caption" style={{ marginTop: 6 }}>
        {others.length ? `${done} of ${others.length} housemate${others.length === 1 ? '' : 's'} paid back` : 'Only the payer is in this bill'}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { backgroundColor: colors.coralSoft, alignItems: 'center', justifyContent: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
    marginBottom: space.sm,
  },
  pressed: { backgroundColor: colors.sand },
  confirm: { borderColor: colors.sage, backgroundColor: colors.sageSoft, marginBottom: space.sm },
  confirmActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm, marginTop: space.md },
  smallButton: { height: 36, paddingHorizontal: space.lg, borderRadius: radius.pill, justifyContent: 'center' },
  ghost: { borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface },
  sage: { backgroundColor: colors.sage },
  coral: { backgroundColor: colors.coral },
  dateBox: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: space.xs,
  },
  stepButton: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.sm },
  quick: {
    paddingHorizontal: space.md,
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  quickOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.sand, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.sage },
});
