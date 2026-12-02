import { useEffect, useRef } from 'react';

import { ensureNotificationPermission, notifyNow, replaceReminders, type Reminder } from '../lib/notifications';
import { billShareCents, shareStatus } from './bills';
import { daysFromToday, formatCents, formatDue, formatMoney } from './dates';
import { firstName, useHouse } from './house-store';
import { shareCents } from './money';
import type { Bill, Chore } from './types';

// Notifications for the logged-in person, all made on their own phone (works in Expo Go):
//  1. Housemates' activity, while Roomie is open: a purchase you're in, a payment to you,
//     your payment confirmed, or a chore becoming your turn.
//     v1.1 adds bills: a new bill you share, a housemate saying they paid their share of your bill,
//     and the payer confirming your share.
//  2. Reminders for your own chores, scheduled on the phone so they arrive even when Roomie is closed:
//     6 pm the evening before it's due and 8 am on the day. v1.1 adds the same for unpaid bill shares.

const EVENING_BEFORE = 18;
const MORNING_OF = 8;

function at(iso: string, dayOffset: number, hour: number) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d + dayOffset, hour, 0, 0);
}

function remindersFor(chores: Chore[], me: string): Reminder[] {
  return chores
    .filter((c) => c.assignedTo === me && !c.isDone && daysFromToday(c.dueDate) >= 0)
    .flatMap((c) => [
      { id: `chore-${c.id}-eve`, title: `Tomorrow: ${c.title}`, body: 'It’s your turn. Tick it off in Roomie when it’s done.', at: at(c.dueDate, -1, EVENING_BEFORE) },
      { id: `chore-${c.id}-day`, title: `Today: ${c.title}`, body: 'It’s your turn today.', at: at(c.dueDate, 0, MORNING_OF) },
    ]);
}

// My unpaid bill shares: 6 pm the evening before the due date and 8 am on the day.
function billRemindersFor(bills: Bill[], me: string): Reminder[] {
  return bills
    .filter((b) => shareStatus(b, me) === 'owes' && daysFromToday(b.dueDate) >= 0)
    .flatMap((b) => [
      { id: `bill-${b.id}-eve`, title: `Bill due tomorrow: ${b.title}`, body: `Your share is ${formatCents(billShareCents(b))}.`, at: at(b.dueDate, -1, EVENING_BEFORE) },
      { id: `bill-${b.id}-day`, title: `Bill due today: ${b.title}`, body: `Pay your ${formatCents(billShareCents(b))} share, then mark it paid in Roomie.`, at: at(b.dueDate, 0, MORNING_OF) },
    ]);
}

type Seen = {
  expenses: Set<string>;
  settlements: Map<string, string>; // id → status
  chores: Map<string, string>; // id → assignedTo
  bills: Map<string, { pending: string[]; paid: string[] }>;
};

// Rendered once inside HouseProvider (see app/_layout.tsx), so it also clears reminders on logout.
export function ActivityAlerts() {
  useActivityAlerts();
  return null;
}

function useActivityAlerts() {
  const { currentUser, houseLoaded, chores, expenses, settlements, bills, memberName } = useHouse();
  const me = currentUser?.id ?? '';
  // Changes of person or house start a fresh baseline instead of announcing everything.
  const baselineKey = `${me}:${currentUser?.houseId ?? ''}`;
  const seen = useRef<Seen | null>(null);
  const seenFor = useRef('');

  // Ask for permission once someone is in a house.
  useEffect(() => {
    if (me && houseLoaded) ensureNotificationPermission();
  }, [me, houseLoaded]);

  // 1. Housemates' activity.
  useEffect(() => {
    if (!me || !houseLoaded) return;
    const who = (uid: string) => firstName(memberName(uid));
    const prev = seen.current;
    const next: Seen = {
      expenses: new Set(expenses.map((e) => e.id)),
      settlements: new Map(settlements.map((s) => [s.id, s.status])),
      chores: new Map(chores.map((c) => [c.id, c.assignedTo])),
      bills: new Map(bills.map((b) => [b.id, { pending: b.pendingShares, paid: b.paidShares }])),
    };
    seen.current = next;
    // The first full load (or a different person logging in) is the baseline, not news.
    if (!prev || seenFor.current !== baselineKey) {
      seenFor.current = baselineKey;
      return;
    }

    for (const e of expenses) {
      if (prev.expenses.has(e.id) || e.paidBy === me || !e.splitBetween.includes(me)) continue;
      notifyNow(`${who(e.paidBy)} added ${e.title}`, `Your share is ${formatCents(shareCents(e))}.`);
    }
    for (const s of settlements) {
      const before = prev.settlements.get(s.id);
      if (!before && s.status === 'pending' && s.toUser === me) {
        notifyNow(`${who(s.fromUser)} says they paid you ${formatMoney(s.amount)}`, 'Check your bank, then tap “Got it” in Roomie.');
      } else if (before === 'pending' && s.status === 'confirmed' && s.fromUser === me) {
        notifyNow('Payment confirmed', `${who(s.toUser)} confirmed your ${formatMoney(s.amount)} payment.`);
      }
    }
    for (const c of chores) {
      const before = prev.chores.get(c.id);
      if (c.assignedTo !== me || before === me || c.isDone) continue;
      const due = formatDue(c.dueDate);
      notifyNow(before ? `Your turn: ${c.title}` : `New chore for you: ${c.title}`, due === 'Overdue' ? 'It’s overdue.' : `Due: ${due}`);
    }
    for (const b of bills) {
      const before = prev.bills.get(b.id);
      const share = formatCents(billShareCents(b));
      if (!before) {
        if (shareStatus(b, me) === 'owes') notifyNow(`${who(b.paidBy)} added ${b.title}`, `Your share is ${share}, due ${formatDue(b.dueDate)}.`);
        continue;
      }
      if (b.paidBy === me) {
        for (const id of b.pendingShares) {
          if (!before.pending.includes(id)) notifyNow(`${who(id)} says they paid ${share}`, `For ${b.title}. Check your bank, then confirm it in Roomie.`);
        }
      } else if (b.paidShares.includes(me) && !before.paid.includes(me)) {
        notifyNow('Bill payment confirmed', `${who(b.paidBy)} confirmed your ${share} share of ${b.title}.`);
      }
    }
  }, [me, baselineKey, houseLoaded, chores, expenses, settlements, bills, memberName]);

  // 2. Reminders for my chores and unpaid bill shares. Rescheduled whenever they change; cleared when logged out.
  const allReminders = [...remindersFor(chores, me), ...billRemindersFor(bills, me)];
  const reminderKey = JSON.stringify(allReminders.map((r) => [r.id, r.title, r.at.getTime()]));
  useEffect(() => {
    if (!houseLoaded && me) return;
    replaceReminders(me ? allReminders : []).catch((e) => console.warn('[roomie] reminders', e));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reminderKey captures the chores and bills that matter
  }, [reminderKey, houseLoaded, me]);
}
