import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { CategoryIcon, SharesProgress, SmallButton } from '../../components/bills';
import { AppText, Avatar, Button, Card, EmptyState, Screen, SectionTitle } from '../../components/ui';
import {
  billLeftoverCents,
  billShareCents,
  categoryInfo,
  collectedCents,
  isOverdue,
  outstandingCents,
  shareStatus,
} from '../../store/bills';
import { formatCents, formatLongDate, formatMoney } from '../../store/dates';
import { firstName, useHouse } from '../../store/house-store';
import { colors, font, space } from '../../theme';

const statusText = {
  payer: { text: 'paid the bill', color: colors.inkSoft },
  paid: { text: 'paid', color: colors.sage },
  pending: { text: 'says they paid', color: colors.inkSoft },
  owes: { text: 'owes', color: colors.coral },
  none: { text: '', color: colors.inkFaint },
} as const;

export default function BillDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bills, currentUser, memberName, userById, markSharePaid, cancelSharePaid, confirmShare, rejectShare, undoShare } =
    useHouse();
  const bill = bills.find((b) => b.id === id);
  if (!currentUser) return null;

  if (!bill) {
    // Deleted on another phone, or not loaded yet.
    return (
      <Screen>
        <BackBar />
        <EmptyState icon="document-text-outline" title="Bill not found" body="It may have been deleted by a housemate." />
      </Screen>
    );
  }

  const me = currentUser.id;
  const share = billShareCents(bill);
  const leftover = billLeftoverCents(bill);
  const myStatus = shareStatus(bill, me);
  const iPaid = bill.paidBy === me;
  const canEdit = bill.createdBy === me || iPaid;
  const payerName = iPaid ? 'You' : firstName(memberName(bill.paidBy));
  const payerPayId = userById(bill.paidBy)?.payId;
  const nameFor = (uid: string) => (uid === me ? 'You' : memberName(uid));
  // Payer first, then everyone else in the split.
  const people = [...bill.splitBetween].sort((a, b) => (a === bill.paidBy ? -1 : b === bill.paidBy ? 1 : 0));
  if (!bill.splitBetween.includes(bill.paidBy)) people.unshift(bill.paidBy);

  const payerActions = (uid: string) => {
    const who = firstName(memberName(uid));
    const status = shareStatus(bill, uid);
    if (status === 'paid') {
      Alert.alert(`Undo ${who}’s payment?`, `Their ${formatCents(share)} share goes back to unpaid.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Mark unpaid', style: 'destructive', onPress: () => undoShare(bill.id, uid) },
      ]);
    } else {
      Alert.alert(`Did ${who} pay you ${formatCents(share)}?`, 'Only confirm once the money is in your account (or they paid cash).', [
        { text: 'Cancel', style: 'cancel' },
        ...(status === 'pending' ? [{ text: 'Not yet', onPress: () => rejectShare(bill.id, uid) }] : []),
        { text: 'Yes, mark paid', onPress: () => confirmShare(bill.id, uid) },
      ]);
    }
  };

  return (
    <Screen>
      <BackBar
        right={
          canEdit ? (
            <Pressable onPress={() => router.push({ pathname: '/bill-form', params: { id: bill.id } })} hitSlop={12}>
              <AppText variant="label" style={{ color: colors.coral }}>
                Edit
              </AppText>
            </Pressable>
          ) : null
        }
      />

      <View style={styles.head}>
        <CategoryIcon category={bill.category} size={52} />
        <View style={{ flex: 1 }}>
          <AppText variant="label">{categoryInfo(bill.category).label}</AppText>
          <AppText variant="title">{bill.title}</AppText>
        </View>
      </View>
      {bill.description ? (
        <AppText variant="body" style={{ marginTop: space.md, color: colors.inkSoft }}>
          {bill.description}
        </AppText>
      ) : null}

      <Card style={styles.amounts}>
        <View style={styles.amountCol}>
          <AppText variant="label">Total</AppText>
          <AppText style={styles.amount}>{formatMoney(bill.amount)}</AppText>
        </View>
        <View style={styles.divider} />
        <View style={styles.amountCol}>
          <AppText variant="label">Each share</AppText>
          <AppText style={[styles.amount, { color: colors.coral }]}>{formatCents(share)}</AppText>
        </View>
      </Card>

      <Card style={{ marginTop: space.md }}>
        <Detail icon="person-outline" label="Paid by" value={payerName} />
        <Detail icon="calendar-outline" label="Bill date" value={formatLongDate(bill.billDate)} />
        <Detail
          icon="alarm-outline"
          label="Pay your share by"
          value={formatLongDate(bill.dueDate)}
          valueColor={isOverdue(bill) ? colors.danger : undefined}
          suffix={isOverdue(bill) ? ' · overdue' : ''}
        />
        <Detail icon="cash-outline" label="Paid back so far" value={`${formatCents(collectedCents(bill))} of ${formatMoney(bill.amount)}`} last />
        <SharesProgress bill={bill} />
      </Card>

      <SectionTitle>{`Split ${bill.splitBetween.length} way${bill.splitBetween.length === 1 ? '' : 's'}`}</SectionTitle>
      <Card style={{ paddingVertical: space.xs }}>
        {people.map((uid, i) => {
          const status = shareStatus(bill, uid);
          const s = statusText[status];
          const payerCanAct = iPaid && uid !== me && status !== 'none';
          return (
            <Pressable
              key={uid}
              disabled={!payerCanAct}
              onPress={() => payerActions(uid)}
              style={[styles.person, i > 0 && styles.personDivider]}
              accessibilityRole={payerCanAct ? 'button' : undefined}
            >
              <Avatar name={memberName(uid)} size={36} />
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">{nameFor(uid)}</AppText>
                {status === 'payer' && bill.splitBetween.includes(uid) ? (
                  <AppText variant="caption">Own share {formatCents(share)} included</AppText>
                ) : null}
              </View>
              <AppText variant="caption" style={{ color: s.color, fontFamily: status === 'owes' ? font.semibold : font.regular }}>
                {status === 'owes' ? `${s.text} ${formatCents(share)}` : status === 'payer' ? `paid ${formatMoney(bill.amount)}` : s.text}
              </AppText>
              {payerCanAct ? <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} /> : null}
            </Pressable>
          );
        })}
      </Card>
      {leftover > 0 ? (
        <AppText variant="caption" style={{ marginTop: space.sm }}>
          {formatMoney(bill.amount)} doesn’t split evenly, so {iPaid ? 'you cover' : `${payerName} covers`} the extra {leftover}c.
        </AppText>
      ) : null}
      {iPaid && outstandingCents(bill) > 0 ? (
        <AppText variant="caption" style={{ marginTop: space.sm }}>
          Tap a housemate to mark their share as paid (for example if they paid cash).
        </AppText>
      ) : null}

      {myStatus === 'owes' ? (
        <Card style={{ marginTop: space.xl }}>
          <AppText variant="bodyStrong">
            Pay {payerName} {formatCents(share)}
          </AppText>
          <AppText variant="caption" style={{ marginTop: 2 }}>
            {payerPayId ? `PayID: ${payerPayId}. ` : ''}Send it in your banking app, then tap below. {payerName} confirms when it
            arrives. Roomie never moves money.
          </AppText>
          <Button label={`I’ve paid my ${formatCents(share)} share`} onPress={() => markSharePaid(bill.id)} style={{ marginTop: space.lg }} />
        </Card>
      ) : null}
      {myStatus === 'pending' ? (
        <Card style={styles.pendingCard}>
          <AppText variant="bodyStrong">Waiting for {payerName} to confirm</AppText>
          <AppText variant="caption">You said you paid your {formatCents(share)} share.</AppText>
          <View style={{ alignItems: 'flex-end', marginTop: space.md }}>
            <SmallButton label="I haven’t paid yet" variant="ghost" onPress={() => cancelSharePaid(bill.id)} />
          </View>
        </Card>
      ) : null}

      {canEdit ? (
        <Button
          label="Add next month’s bill"
          icon="repeat"
          variant="ghost"
          onPress={() => router.push({ pathname: '/bill-form', params: { copyOf: bill.id } })}
          style={{ marginTop: space.xl }}
        />
      ) : null}
    </Screen>
  );
}

function BackBar({ right }: { right?: ReactNode }) {
  return (
    <View style={styles.bar}>
      <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Back">
        <Ionicons name="chevron-back" size={26} color={colors.ink} />
      </Pressable>
      {right}
    </View>
  );
}

function Detail({
  icon,
  label,
  value,
  valueColor,
  suffix = '',
  last,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  valueColor?: string;
  suffix?: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.detail, !last && styles.detailDivider]}>
      <Ionicons name={icon} size={18} color={colors.inkSoft} />
      <AppText variant="caption" style={{ flex: 1 }}>
        {label}
      </AppText>
      <AppText variant="bodyStrong" style={valueColor ? { color: valueColor } : undefined}>
        {value}
        {suffix}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginLeft: -6, marginBottom: space.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  amounts: { flexDirection: 'row', marginTop: space.lg },
  amountCol: { flex: 1, alignItems: 'center' },
  amount: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, color: colors.ink, marginTop: 2 },
  divider: { width: 1, backgroundColor: colors.line },
  detail: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  detailDivider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  personDivider: { borderTopWidth: 1, borderTopColor: colors.line },
  pendingCard: { marginTop: space.xl, backgroundColor: colors.sand, borderColor: colors.sand },
});
