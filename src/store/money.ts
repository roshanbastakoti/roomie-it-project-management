import type { Expense, Settlement } from './types';

// All maths is done in whole cents so splits never drift.
export const toCents = (dollars: number) => Math.round(dollars * 100);

// What each person in the split owes. Any leftover cents (e.g. $100 / 3) are covered by the payer.
export function shareCents(e: Pick<Expense, 'amount' | 'splitBetween'>) {
  return Math.floor(toCents(e.amount) / Math.max(e.splitBetween.length, 1));
}

export function leftoverCents(e: Pick<Expense, 'amount' | 'splitBetween'>) {
  return toCents(e.amount) - shareCents(e) * Math.max(e.splitBetween.length, 1);
}

export type Balance = {
  userId: string;
  net: number; // cents; positive = they owe you, negative = you owe them
  pendingFromMe: Settlement | null; // I said I paid them, waiting for them to confirm
  pendingToMe: Settlement | null; // they said they paid me, waiting for me to confirm
};

// Running balance between `me` and every other person, across all purchases and confirmed payments.
export function balancesFor(me: string, expenses: Expense[], settlements: Settlement[]): Balance[] {
  const map = new Map<string, Balance>();
  const get = (userId: string) => {
    if (!map.has(userId)) map.set(userId, { userId, net: 0, pendingFromMe: null, pendingToMe: null });
    return map.get(userId)!;
  };

  for (const e of expenses) {
    const share = shareCents(e);
    if (e.paidBy === me) {
      for (const p of e.splitBetween) if (p !== me) get(p).net += share;
    } else if (e.splitBetween.includes(me)) {
      get(e.paidBy).net -= share;
    }
  }

  for (const s of settlements) {
    if (s.fromUser !== me && s.toUser !== me) continue;
    const other = s.fromUser === me ? s.toUser : s.fromUser;
    if (s.status === 'pending') {
      if (s.fromUser === me) get(other).pendingFromMe = s;
      else get(other).pendingToMe = s;
      continue;
    }
    // A confirmed payment from me reduces what I owe them, and vice versa.
    get(other).net += s.fromUser === me ? toCents(s.amount) : -toCents(s.amount);
  }

  return [...map.values()];
}

export function totalsFor(balances: Balance[]) {
  let owed = 0;
  let owe = 0;
  for (const b of balances) {
    if (b.net > 0) owed += b.net;
    else owe -= b.net;
  }
  return { owed, owe, net: owed - owe };
}
