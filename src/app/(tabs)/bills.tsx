import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { BillRow, ShareConfirmCard } from '../../components/bills';
import { AppText, Button, Card, EmptyState, Screen, ScreenHeader, SectionTitle } from '../../components/ui';
import { billTotalsFor, isSettled } from '../../store/bills';
import { formatCents } from '../../store/dates';
import { useHouse } from '../../store/house-store';
import { colors, font, space } from '../../theme';

// Household bills (added in v1.1 for the IT Project Management version).
// Rent, power, water and internet: one person pays the provider, everyone's share is tracked per bill.
export default function BillsScreen() {
  const { currentUser, bills, billsError, houseLoaded } = useHouse();
  if (!currentUser) return null;

  const addBill = () => router.push('/bill-form');
  const totals = billTotalsFor(currentUser.id, bills);
  const open = bills.filter((b) => !isSettled(b));
  const settled = bills.filter(isSettled);

  return (
    <Screen>
      <ScreenHeader title="Bills" subtitle="Rent, power, internet: who’s paid their share" onAdd={addBill} addLabel="Add bill" />

      <Card style={styles.summary}>
        <View style={styles.half}>
          <AppText variant="label">Your unpaid shares</AppText>
          <AppText style={[styles.amount, { color: colors.coral }]}>{formatCents(totals.oweCents)}</AppText>
          {totals.pendingCents ? (
            <AppText variant="caption">+ {formatCents(totals.pendingCents)} awaiting confirmation</AppText>
          ) : null}
        </View>
        <View style={styles.divider} />
        <View style={styles.half}>
          <AppText variant="label">Owed to you</AppText>
          <AppText style={[styles.amount, { color: colors.sage }]}>{formatCents(totals.owedCents)}</AppText>
        </View>
      </Card>

      {billsError ? (
        <Card style={styles.error}>
          <Ionicons name="cloud-offline-outline" size={22} color={colors.danger} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong">Couldn’t load bills</AppText>
            <AppText variant="caption">{billsError}</AppText>
          </View>
        </Card>
      ) : !houseLoaded ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.coral} />
          <AppText variant="caption" style={{ marginTop: space.sm }}>
            Loading bills…
          </AppText>
        </View>
      ) : bills.length === 0 ? (
        <>
          <EmptyState
            icon="document-text-outline"
            title="No bills yet"
            body="Paid the rent, electricity or internet? Add the bill and Roomie tracks who has paid their share."
          />
          <Button label="Add a bill" icon="add" variant="dark" onPress={addBill} />
        </>
      ) : (
        <>
          {totals.toConfirm.length ? (
            <>
              <SectionTitle>Confirm payments</SectionTitle>
              {totals.toConfirm.map(({ bill, userId }) => (
                <ShareConfirmCard key={`${bill.id}-${userId}`} bill={bill} userId={userId} />
              ))}
            </>
          ) : null}

          <SectionTitle>{`Open bills${open.length ? ` (${open.length})` : ''}`}</SectionTitle>
          {open.length ? (
            open.map((b) => <BillRow key={b.id} bill={b} />)
          ) : (
            <AppText variant="caption">Every bill has been paid back. Nice.</AppText>
          )}

          {settled.length ? (
            <>
              <SectionTitle>History</SectionTitle>
              {settled.map((b) => (
                <BillRow key={b.id} bill={b} />
              ))}
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', paddingVertical: space.lg },
  half: { flex: 1, alignItems: 'center', paddingHorizontal: space.xs },
  divider: { width: 1, backgroundColor: colors.line },
  amount: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, marginTop: 2 },
  loading: { alignItems: 'center', paddingVertical: space.xxl },
  error: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.lg, borderColor: colors.danger },
});
