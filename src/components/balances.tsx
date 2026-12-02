import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatCents, formatMoney } from '../store/dates';
import { firstName, useHouse } from '../store/house-store';
import type { Balance } from '../store/money';
import type { Settlement } from '../store/types';
import { colors, radius, space } from '../theme';
import { AppText, Avatar, Card } from './ui';

// "Zing says they paid you $32.34" — the receiver checks their bank, then confirms.
export function ConfirmPaymentCard({ settlement }: { settlement: Settlement }) {
  const { memberName, confirmPayment, rejectPayment } = useHouse();
  const who = firstName(memberName(settlement.fromUser));

  return (
    <Card style={styles.confirm}>
      <AppText variant="bodyStrong">
        {who} says they paid you {formatMoney(settlement.amount)}
      </AppText>
      <AppText variant="caption">Check your bank account, then confirm it arrived.</AppText>
      <View style={styles.confirmActions}>
        <Pressable onPress={() => rejectPayment(settlement.id)} style={[styles.smallButton, styles.ghost]} hitSlop={4}>
          <AppText variant="label" style={{ color: colors.ink }}>
            Not yet
          </AppText>
        </Pressable>
        <Pressable onPress={() => confirmPayment(settlement.id)} style={[styles.smallButton, styles.sage]} hitSlop={4}>
          <AppText variant="label" style={{ color: colors.surface }}>
            Got it
          </AppText>
        </Pressable>
      </View>
    </Card>
  );
}

export function BalanceRow({ balance }: { balance: Balance }) {
  const { memberName, house } = useHouse();
  const name = memberName(balance.userId);
  const movedOut = !house?.members.includes(balance.userId);
  const owe = balance.net < 0;

  let text = 'All square';
  let color = colors.inkFaint;
  if (balance.pendingFromMe) {
    text = `Waiting for them to confirm ${formatMoney(balance.pendingFromMe.amount)}`;
    color = colors.inkSoft;
  } else if (owe) {
    text = `You owe ${formatCents(-balance.net)}`;
    color = colors.coral;
  } else if (balance.net > 0) {
    text = `Owes you ${formatCents(balance.net)}`;
    color = colors.sage;
  }

  return (
    <View style={styles.balanceRow}>
      <Avatar name={name} size={40} />
      <View style={{ flex: 1 }}>
        <AppText variant="bodyStrong">
          {firstName(name)}
          {movedOut ? ' (moved out)' : ''}
        </AppText>
        <AppText variant="caption" style={{ color }}>
          {text}
        </AppText>
      </View>
      {owe && !balance.pendingFromMe ? (
        <Pressable
          onPress={() => router.push({ pathname: '/settle/[userId]', params: { userId: balance.userId } })}
          style={[styles.smallButton, styles.coral]}
          accessibilityRole="button"
        >
          <AppText variant="label" style={{ color: colors.surface }}>
            Settle up
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  confirm: { borderColor: colors.sage, backgroundColor: colors.sageSoft, marginBottom: space.sm },
  confirmActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm, marginTop: space.md },
  smallButton: { height: 36, paddingHorizontal: space.lg, borderRadius: radius.pill, justifyContent: 'center' },
  ghost: { borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface },
  sage: { backgroundColor: colors.sage },
  coral: { backgroundColor: colors.coral },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
});
