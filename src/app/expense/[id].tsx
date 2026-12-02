import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Avatar, Button, Card, Screen, SectionTitle } from '../../components/ui';
import { formatCents, formatDay, formatMoney } from '../../store/dates';
import { firstName, useHouse, useReceipt } from '../../store/house-store';
import { leftoverCents, shareCents } from '../../store/money';
import { colors, font, radius, space } from '../../theme';

export default function ExpenseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { expenses, currentUser, memberName, balances } = useHouse();
  const expense = expenses.find((e) => e.id === id);
  const receipt = useReceipt(expense);
  const [viewing, setViewing] = useState(false);
  if (!expense || !currentUser) return null;

  const share = shareCents(expense);
  const leftover = leftoverCents(expense);
  const iPaid = expense.paidBy === currentUser.id;
  const payerFirst = iPaid ? 'You' : firstName(memberName(expense.paidBy));
  const nameFor = (uid: string) => (uid === currentUser.id ? 'You' : memberName(uid));
  const owePayer = !iPaid && (balances.find((b) => b.userId === expense.paidBy)?.net ?? 0) < 0;

  return (
    <Screen>
      <View style={styles.bar}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={26} color={colors.ink} />
        </Pressable>
        {iPaid ? (
          <Pressable onPress={() => router.push({ pathname: '/expense-form', params: { id: expense.id } })} hitSlop={12}>
            <AppText variant="label" style={{ color: colors.coral }}>
              Edit
            </AppText>
          </Pressable>
        ) : null}
      </View>

      {receipt.preview ? (
        // Shows the small thumbnail straight away, then the full photo once it has downloaded.
        <Pressable onPress={() => receipt.image && setViewing(true)} accessibilityRole="imagebutton" accessibilityLabel="Receipt photo. Tap to enlarge">
          <Image source={{ uri: receipt.preview }} style={styles.receipt} resizeMode="cover" blurRadius={receipt.image ? 0 : 2} />
          <View style={styles.receiptBadge}>
            {receipt.loading ? (
              <ActivityIndicator size="small" color={colors.surface} />
            ) : (
              <Ionicons name={receipt.failed ? 'alert-circle-outline' : 'expand-outline'} size={16} color={colors.surface} />
            )}
            <AppText variant="label" style={{ color: colors.surface }}>
              {receipt.loading ? 'Loading receipt' : receipt.failed ? 'Couldn’t load receipt' : 'View receipt'}
            </AppText>
          </View>
        </Pressable>
      ) : (
        <View style={[styles.receipt, styles.noReceipt]}>
          <Ionicons name="receipt-outline" size={32} color={colors.inkFaint} />
          <AppText variant="caption" style={{ marginTop: space.xs }}>
            No receipt attached
          </AppText>
        </View>
      )}

      <AppText variant="title" style={{ marginTop: space.xl }}>
        {expense.title}
      </AppText>
      <AppText variant="caption">
        {payerFirst} paid · {formatDay(expense.createdAt)}
      </AppText>

      <Card style={styles.amounts}>
        <View style={styles.amountCol}>
          <AppText variant="label">Total</AppText>
          <AppText style={styles.amount}>{formatMoney(expense.amount)}</AppText>
        </View>
        <View style={styles.divider} />
        <View style={styles.amountCol}>
          <AppText variant="label">Each person</AppText>
          <AppText style={[styles.amount, { color: colors.coral }]}>{formatCents(share)}</AppText>
        </View>
      </Card>

      <SectionTitle>{`Split ${expense.splitBetween.length} ways`}</SectionTitle>
      <Card style={{ paddingVertical: space.xs }}>
        {expense.splitBetween.map((uid, i) => (
          <View key={uid} style={[styles.person, i > 0 && styles.personDivider]}>
            <Avatar name={memberName(uid)} size={36} />
            <AppText variant="bodyStrong" style={{ flex: 1 }}>
              {nameFor(uid)}
            </AppText>
            <AppText variant="caption" style={{ color: uid === expense.paidBy ? colors.inkSoft : colors.ink }}>
              {uid === expense.paidBy ? 'paid the bill' : formatCents(share)}
            </AppText>
          </View>
        ))}
      </Card>
      {leftover > 0 ? (
        <AppText variant="caption" style={{ marginTop: space.sm }}>
          {formatMoney(expense.amount)} doesn’t split evenly, so {payerFirst === 'You' ? 'you cover' : `${payerFirst} covers`} the
          extra {leftover}c.
        </AppText>
      ) : null}

      {owePayer ? (
        <Button
          label={`Settle up with ${payerFirst}`}
          onPress={() => router.push({ pathname: '/settle/[userId]', params: { userId: expense.paidBy } })}
          style={{ marginTop: space.xl }}
        />
      ) : null}

      <Modal visible={viewing && !!receipt.image} animationType="fade" onRequestClose={() => setViewing(false)}>
        <SafeAreaView style={styles.viewer}>
          <Pressable onPress={() => setViewing(false)} hitSlop={12} style={styles.viewerClose} accessibilityLabel="Close receipt">
            <Ionicons name="close" size={28} color={colors.surface} />
          </Pressable>
          {receipt.image ? <Image source={{ uri: receipt.image }} style={{ flex: 1 }} resizeMode="contain" accessibilityLabel="Receipt photo" /> : null}
        </SafeAreaView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginLeft: -6, marginBottom: space.lg },
  receipt: { width: '100%', height: 240, borderRadius: radius.lg, backgroundColor: colors.sand },
  noReceipt: { alignItems: 'center', justifyContent: 'center', height: 140 },
  receiptBadge: {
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
  viewer: { flex: 1, backgroundColor: '#000' },
  viewerClose: { alignSelf: 'flex-end', padding: space.lg },
  amounts: { flexDirection: 'row', marginTop: space.lg },
  amountCol: { flex: 1, alignItems: 'center' },
  amount: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, color: colors.ink, marginTop: 2 },
  divider: { width: 1, backgroundColor: colors.line },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  personDivider: { borderTopWidth: 1, borderTopColor: colors.line },
});
