import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ConfirmPaymentCard } from '../../components/balances';
import { ChoreRow, ExpenseRow } from '../../components/rows';
import { AppText, Avatar, Card, Screen, SectionTitle } from '../../components/ui';
import { billTotalsFor } from '../../store/bills';
import { formatCents, formatDue } from '../../store/dates';
import { firstName, useHouse } from '../../store/house-store';
import { totalsFor } from '../../store/money';
import { colors, font, radius, space } from '../../theme';

export default function HomeScreen() {
  const { currentUser, house, members, chores, expenses, balances, bills } = useHouse();
  if (!currentUser || !house) return null;

  const myChores = chores
    .filter((c) => c.assignedTo === currentUser.id && !c.isDone)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const { owe, owed, net } = totalsFor(balances);
  const toConfirm = balances.flatMap((b) => (b.pendingToMe ? [b.pendingToMe] : []));
  const recent = expenses.slice(0, 2);
  const billTotals = billTotalsFor(currentUser.id, bills);
  const nextBill = billTotals.myUnpaid[0];

  return (
    <Screen>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption">{house.name}</AppText>
          <AppText variant="title">Hi {firstName(currentUser.name)}</AppText>
        </View>
        <Pressable onPress={() => router.navigate('/house')} accessibilityLabel="Your house" hitSlop={8}>
          <Avatar name={currentUser.name} size={44} />
        </Pressable>
      </View>

      {toConfirm.map((s) => (
        <ConfirmPaymentCard key={s.id} settlement={s} />
      ))}

      <Pressable onPress={() => router.navigate('/expenses')} style={styles.balance}>
        <AppText variant="label" style={{ color: colors.inkFaint }}>
          {net === 0 ? 'You’re all square' : net > 0 ? 'Your housemates owe you' : 'You owe your housemates'}
        </AppText>
        <AppText style={styles.balanceValue}>{formatCents(Math.abs(net))}</AppText>
        <View style={styles.balanceFoot}>
          <AppText variant="caption" style={{ color: colors.sand }}>
            Owed {formatCents(owed)} · Owe {formatCents(owe)}
          </AppText>
          {owe > 0 ? (
            <AppText variant="label" style={{ color: colors.coral }}>
              Settle up
            </AppText>
          ) : null}
        </View>
      </Pressable>

      <Pressable onPress={() => router.push('/expense-form')} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
        <Card style={styles.snap}>
          <View style={styles.snapIcon}>
            <Ionicons name="camera" size={22} color={colors.surface} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">Bought something for the house?</AppText>
            <AppText variant="caption">Snap the receipt and split it with {members.length > 2 ? 'everyone' : 'your housemate'}</AppText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
        </Card>
      </Pressable>

      {nextBill || billTotals.toConfirm.length ? (
        <Pressable onPress={() => router.navigate('/bills')} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
          <Card style={styles.snap}>
            <View style={[styles.snapIcon, { backgroundColor: colors.ink }]}>
              <Ionicons name="document-text" size={20} color={colors.cream} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong">
                {nextBill ? `You owe ${formatCents(billTotals.oweCents)} on bills` : 'Bill payments to confirm'}
              </AppText>
              <AppText variant="caption">
                {nextBill
                  ? `${nextBill.title} · ${formatDue(nextBill.dueDate) === 'Overdue' ? 'overdue' : `due ${formatDue(nextBill.dueDate)}`}`
                  : `${billTotals.toConfirm.length} housemate${billTotals.toConfirm.length === 1 ? ' says they' : 's say they'} paid you`}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
          </Card>
        </Pressable>
      ) : null}

      <SectionTitle action="All chores" onAction={() => router.navigate('/chores')}>
        Your turn
      </SectionTitle>
      {myChores.length ? (
        myChores.slice(0, 3).map((c) => <ChoreRow key={c.id} chore={c} />)
      ) : (
        <Card>
          <AppText variant="body" style={{ color: colors.inkSoft }}>
            Nothing on your list. Nice.
          </AppText>
        </Card>
      )}

      {recent.length ? (
        <>
          <SectionTitle action="All expenses" onAction={() => router.navigate('/expenses')}>
            Recent purchases
          </SectionTitle>
          {recent.map((e) => (
            <ExpenseRow key={e.id} expense={e} />
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', marginBottom: space.xl },
  balance: { backgroundColor: colors.ink, borderRadius: radius.lg, padding: space.xl },
  balanceValue: { fontFamily: font.bold, fontSize: 40, lineHeight: 48, letterSpacing: -1, color: colors.cream, marginTop: space.xs },
  balanceFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.md },
  snap: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md },
  snapIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
