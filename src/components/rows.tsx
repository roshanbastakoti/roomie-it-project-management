import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Alert, Image, Pressable, StyleSheet, View } from 'react-native';

import { daysFromToday, formatCents, formatDay, formatDue, formatMoney } from '../store/dates';
import { firstName, nextTurn, useHouse } from '../store/house-store';
import { shareCents } from '../store/money';
import type { Chore, Expense } from '../store/types';
import { colors, font, radius, space } from '../theme';
import { AppText, Checkbox } from './ui';

export function ChoreRow({ chore }: { chore: Chore }) {
  const { completeChore, reopenChore, memberName, currentUser, isAdmin } = useHouse();
  const overdue = !chore.isDone && daysFromToday(chore.dueDate) < 0;
  const mine = chore.assignedTo === currentUser?.id;
  const nameFor = (id: string) => (id === currentUser?.id ? 'You' : firstName(memberName(id)));
  const repeats = chore.repeat !== 'none';
  // Whoever's turn it is ticks it off; only the admin can edit it.
  const canTick = mine || isAdmin;

  const onTick = () => {
    if (!repeats) return chore.isDone ? reopenChore(chore.id) : completeChore(chore.id);
    const next = nextTurn(chore);
    Alert.alert(`Done with “${chore.title}”?`, `Next turn: ${nameFor(next.assignedTo)}, ${formatDue(next.dueDate)}.`, [
      { text: 'Not yet', style: 'cancel' },
      { text: 'Done', onPress: () => completeChore(chore.id) },
    ]);
  };

  const nextPerson = repeats && chore.rotation.length > 1 ? nameFor(nextTurn(chore).assignedTo) : null;

  return (
    <Pressable
      disabled={!isAdmin}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/chore-form', params: { id: chore.id } })}
    >
      {canTick ? (
        <Checkbox checked={chore.isDone} label={`Mark ${chore.title} done`} onPress={onTick} />
      ) : (
        <View style={[styles.lockedBox, chore.isDone && { backgroundColor: colors.sageSoft, borderColor: colors.sageSoft }]}>
          {chore.isDone ? <Ionicons name="checkmark" size={16} color={colors.sage} /> : null}
        </View>
      )}
      <View style={styles.main}>
        <AppText variant="bodyStrong" style={chore.isDone && styles.done} numberOfLines={1}>
          {chore.title}
        </AppText>
        <View style={styles.metaRow}>
          <AppText variant="caption">
            {nameFor(chore.assignedTo)} ·{' '}
            <AppText variant="caption" style={overdue && { color: colors.danger, fontFamily: font.semibold }}>
              {chore.isDone ? 'Done' : formatDue(chore.dueDate)}
            </AppText>
          </AppText>
          {repeats ? (
            <>
              <Ionicons name="repeat" size={13} color={colors.inkFaint} style={{ marginLeft: 6 }} />
              <AppText variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>
                {nextPerson ? ` then ${nextPerson}` : chore.repeat === 'weekly' ? ' weekly' : ' fortnightly'}
              </AppText>
            </>
          ) : null}
        </View>
      </View>
      {isAdmin ? <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} /> : null}
    </Pressable>
  );
}

export function ExpenseRow({ expense }: { expense: Expense }) {
  const { memberName, currentUser } = useHouse();
  if (!currentUser) return null;

  const share = shareCents(expense);
  const iPaid = expense.paidBy === currentUser.id;
  const payer = iPaid ? 'You' : firstName(memberName(expense.paidBy));
  const othersInSplit = expense.splitBetween.filter((id) => id !== expense.paidBy).length;

  let status = 'not involved';
  let statusColor = colors.inkFaint;
  if (iPaid) {
    status = othersInSplit ? `you lent ${formatCents(share * othersInSplit)}` : 'just you';
    statusColor = othersInSplit ? colors.sage : colors.inkFaint;
  } else if (expense.splitBetween.includes(currentUser.id)) {
    status = `you borrowed ${formatCents(share)}`;
    statusColor = colors.coral;
  }

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/expense/[id]', params: { id: expense.id } })}
    >
      {expense.receiptThumb || expense.receiptUrl ? (
        <Image source={{ uri: expense.receiptThumb ?? expense.receiptUrl ?? undefined }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.thumbEmpty]}>
          <Ionicons name="receipt-outline" size={18} color={colors.coral} />
        </View>
      )}
      <View style={styles.main}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {expense.title}
        </AppText>
        <AppText variant="caption">
          {payer} paid · {formatDay(expense.createdAt)}
        </AppText>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <AppText variant="bodyStrong">{formatMoney(expense.amount)}</AppText>
        <AppText variant="caption" style={{ color: statusColor }}>
          {status}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  main: { flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  done: { color: colors.inkFaint, textDecorationLine: 'line-through' },
  lockedBox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.sand },
  thumbEmpty: { backgroundColor: colors.coralSoft, alignItems: 'center', justifyContent: 'center' },
});
