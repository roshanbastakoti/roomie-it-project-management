import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BalanceRow, ConfirmPaymentCard } from '../../components/balances';
import { ExpenseRow } from '../../components/rows';
import { AppText, Button, Card, EmptyState, Screen, ScreenHeader, SectionTitle } from '../../components/ui';
import { formatCents } from '../../store/dates';
import { useHouse } from '../../store/house-store';
import { totalsFor } from '../../store/money';
import { colors, font, space } from '../../theme';

export default function ExpensesScreen() {
  const { expenses, currentUser, members, balances } = useHouse();
  if (!currentUser) return null;

  const { owe, owed } = totalsFor(balances);
  const toConfirm = balances.flatMap((b) => (b.pendingToMe ? [b.pendingToMe] : []));
  // Everyone still in the house, plus anyone who moved out but still has money outstanding.
  const memberIds = members.map((m) => m.id).filter((id) => id !== currentUser.id);
  const rows = [
    ...memberIds.map((id) => balances.find((b) => b.userId === id) ?? { userId: id, net: 0, pendingFromMe: null, pendingToMe: null }),
    ...balances.filter((b) => !memberIds.includes(b.userId) && b.userId !== currentUser.id && b.net !== 0),
  ];
  const addPurchase = () => router.push('/expense-form');

  return (
    <Screen>
      <ScreenHeader title="Expenses" subtitle="Receipts, splits and paying back" onAdd={addPurchase} addLabel="Add purchase" />

      <Card style={styles.summary}>
        <View style={styles.half}>
          <AppText variant="label">You’re owed</AppText>
          <AppText style={[styles.amount, { color: colors.sage }]}>{formatCents(owed)}</AppText>
        </View>
        <View style={styles.divider} />
        <View style={styles.half}>
          <AppText variant="label">You owe</AppText>
          <AppText style={[styles.amount, { color: colors.coral }]}>{formatCents(owe)}</AppText>
        </View>
      </Card>

      {toConfirm.length ? (
        <>
          <SectionTitle>Confirm payments</SectionTitle>
          {toConfirm.map((s) => (
            <ConfirmPaymentCard key={s.id} settlement={s} />
          ))}
        </>
      ) : null}

      <SectionTitle>Balances</SectionTitle>
      {rows.length ? (
        <Card style={{ paddingVertical: space.xs }}>
          {rows.map((b, i) => (
            <View key={b.userId} style={i > 0 && styles.rowDivider}>
              <BalanceRow balance={b} />
            </View>
          ))}
        </Card>
      ) : (
        <AppText variant="caption">Invite housemates to start splitting costs.</AppText>
      )}

      <Button label="Snap a receipt" icon="camera-outline" variant="dark" onPress={addPurchase} style={{ marginTop: space.xl }} />

      {expenses.length === 0 ? (
        <EmptyState
          icon="receipt-outline"
          title="No purchases yet"
          body="Bought something for the house? Snap the receipt and Roomie works out who owes what."
        />
      ) : (
        <>
          <SectionTitle>Purchases</SectionTitle>
          {expenses.map((e) => (
            <ExpenseRow key={e.id} expense={e} />
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', paddingVertical: space.lg },
  half: { flex: 1, alignItems: 'center' },
  divider: { width: 1, backgroundColor: colors.line },
  amount: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, marginTop: 2 },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.line },
});
