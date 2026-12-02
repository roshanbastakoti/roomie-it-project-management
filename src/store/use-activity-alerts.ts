import { useEffect, useRef } from 'react';

import { ensureNotificationPermission, notifyNow, replaceReminders, type Reminder } from '../lib/notifications';
import { daysFromToday, formatCents, formatDue, formatMoney } from './dates';
import { firstName, useHouse } from './house-store';
import { shareCents } from './money';
import type { Chore } from './types';

// Notifications for the logged-in person, all made on their own phone (works in Expo Go):
//  1. Housemates' activity, while Roomie is open: a purchase you're in, a payment to you,
//     your payment confirmed, or a chore becoming your turn.
//  2. Reminders for your own chores, scheduled on the phone so they arrive even when Roomie is closed:
//     6 pm the evening before it's due and 8 am on the day.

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

type Seen = {
  expenses: Set<string>;
  settlements: Map<string, string>; // id → status
  chores: Map<string, string>; // id → assignedTo
};

// Rendered once inside HouseProvider (see app/_layout.tsx), so it also clears reminders on logout.
export function ActivityAlerts() {
  useActivityAlerts();
  return null;
}

function useActivityAlerts() {
  const { currentUser, houseLoaded, chores, expenses, settlements, memberName } = useHouse();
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
  }, [me, baselineKey, houseLoaded, chores, expenses, settlements, memberName]);

  // 2. Reminders for my chores. Rescheduled whenever chores change; cleared when logged out.
  const reminderKey = JSON.stringify(remindersFor(chores, me).map((r) => [r.id, r.title, r.at.getTime()]));
  useEffect(() => {
    if (!houseLoaded && me) return;
    replaceReminders(me ? remindersFor(chores, me) : []).catch((e) => console.warn('[roomie] reminders', e));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reminderKey captures the chores that matter
  }, [reminderKey, houseLoaded, me]);
}
