import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type WriteBatch,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';

import { auth, db } from '../lib/firebase';
import { prepareReceipt, type PreparedReceipt } from '../lib/receipt';
import { addDays, daysFromToday } from './dates';
import { sortBills, type BillInput, parseAmount } from './bills';
import { balancesFor, type Balance } from './money';
import type { Bill, Chore, Expense, House, Receipt, Settlement, User } from './types';

// All app data lives in Firebase:
//   Auth       → accounts and passwords
//   Firestore  → users, houses, invites, chores, expenses, receipts, settlements, bills (shapes in types.ts)
// Every screen reads live snapshots, so a change on one phone shows up on the others in about a second.
// Who may read or write what is enforced by firestore.rules, not just by the checks below.

const usersCol = collection(db, 'users');
const housesCol = collection(db, 'houses');
const choresCol = collection(db, 'chores');
const expensesCol = collection(db, 'expenses');
const settlementsCol = collection(db, 'settlements');
const receiptsCol = collection(db, 'receipts');
const billsCol = collection(db, 'bills');
const inviteRef = (code: string) => doc(db, 'invites', code);

// Documents don't store their own id; it's added when they're read.
const withId = <T,>(snap: QueryDocumentSnapshot<DocumentData>) => ({ ...snap.data(), id: snap.id }) as T;
const withoutId = <T extends { id?: string }>({ id: _id, ...rest }: T) => rest;

function makeInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

// Where a repeating chore goes after it's done: next person in the rotation, next due date in the future.
export function nextTurn(chore: Chore) {
  const step = chore.repeat === 'fortnightly' ? 14 : 7;
  let dueDate = addDays(chore.dueDate, step);
  while (daysFromToday(dueDate) < 0) dueDate = addDays(dueDate, step);
  const i = chore.rotation.indexOf(chore.assignedTo);
  const assignedTo = chore.rotation.length ? chore.rotation[(i + 1) % chore.rotation.length] : chore.assignedTo;
  return { assignedTo, dueDate };
}

// Turns Firebase error codes into something a housemate can act on.
export function friendlyError(e: unknown): string {
  const code = e instanceof FirebaseError ? e.code : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'That email and password don’t match an account';
    case 'auth/email-already-in-use':
      return 'There’s already an account with this email';
    case 'auth/weak-password':
      return 'Use at least 6 characters';
    case 'auth/too-many-requests':
      return 'Too many tries. Wait a minute and try again.';
    case 'auth/network-request-failed':
    case 'unavailable':
      return 'No internet connection. Check your connection and try again.';
    case 'permission-denied':
      return 'You don’t have permission to do that.';
    default:
      return e instanceof Error ? e.message : 'Something went wrong. Try again.';
  }
}

// Most writes show up on screen straight away (Firestore applies them locally first), so screens
// don't wait for them. If the server later rejects one, tell the person instead of failing silently.
function inBackground(what: string, work: Promise<unknown>) {
  work.catch((e) => {
    console.warn(`[roomie] ${what} failed`, e);
    Alert.alert(`Couldn’t ${what}`, friendlyError(e));
  });
}

// newPhoto: a photo just taken or picked on this phone, or null to keep the saved receipt.
type ExpenseInput = { title: string; amount: number; splitBetween: string[]; newPhoto: string | null };

// 'saved' = the server has it. 'queued' = no reply yet (usually no signal): Firestore keeps the
// write on the phone and sends it when it's back online.
export type SaveResult = 'saved' | 'queued';

// Saving a purchase waits for the server, so the form can stay open if the upload fails.
// Offline, a write never settles, so after a while stop waiting and let it finish in the background.
async function commitOrQueue(what: string, batch: WriteBatch, waitMs = 30_000): Promise<SaveResult> {
  const commit = batch.commit();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<'queued'>((resolve) => {
    timer = setTimeout(() => resolve('queued'), waitMs);
  });
  try {
    const result = await Promise.race([commit.then(() => 'saved' as const), timeout]);
    if (result === 'queued') inBackground(what, commit);
    return result;
  } catch (e) {
    throw new Error(friendlyError(e));
  } finally {
    clearTimeout(timer);
  }
}

async function shrinkPhoto(uri: string): Promise<PreparedReceipt> {
  try {
    return await prepareReceipt(uri);
  } catch (e) {
    console.warn('[roomie] receipt photo', e);
    throw new Error(e instanceof Error && e.message.includes('too large') ? e.message : 'Couldn’t read that photo. Try taking it again.');
  }
}

const receiptDoc = (houseId: string, paidBy: string, photo: PreparedReceipt): Omit<Receipt, 'id'> => ({
  houseId,
  paidBy,
  image: photo.image,
  width: photo.width,
  height: photo.height,
  bytes: photo.bytes,
  uploadedAt: new Date().toISOString(),
});

type HouseStore = {
  currentUser: User | null;
  house: House | null;
  houseLoaded: boolean; // everything in the house has arrived from the server at least once
  isAdmin: boolean;
  members: User[];
  chores: Chore[];
  expenses: Expense[];
  settlements: Settlement[];
  balances: Balance[]; // current user vs everyone they share money with
  bills: Bill[]; // household bills, newest first (v1.1)
  billsError: string | null; // the bills listener failed (shown on the Bills tab)

  // These talk to the server and throw an Error with a readable message if they fail.
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  createHouse: (name: string) => Promise<void>;
  joinHouse: (code: string) => Promise<boolean>; // false if the code doesn't match a house
  signOut: () => void;
  setPayId: (payId: string) => void;

  // Admin only
  addChore: (data: Omit<Chore, 'id' | 'houseId' | 'isDone' | 'lastDoneBy'>) => void;
  updateChore: (id: string, patch: Partial<Chore>) => void;
  deleteChore: (id: string) => void;
  removeMember: (userId: string) => void;
  makeAdmin: (userId: string) => void;
  newInviteCode: () => void;

  // Anyone
  completeChore: (id: string) => void;
  reopenChore: (id: string) => void;
  leaveHouse: () => void;
  addExpense: (data: ExpenseInput) => Promise<SaveResult>; // throws a readable Error if it fails
  updateExpense: (id: string, data: ExpenseInput) => Promise<SaveResult>;
  deleteExpense: (id: string) => void;
  recordPayment: (toUser: string, amount: number) => void;
  confirmPayment: (settlementId: string) => void;
  rejectPayment: (settlementId: string) => void;

  // Household bills (v1.1). Creator or payer edits/deletes; each housemate marks their own share;
  // only the payer confirms, rejects or undoes a share.
  addBill: (data: BillInput) => Promise<SaveResult>; // throws a readable Error if it fails
  updateBill: (id: string, data: BillInput) => Promise<SaveResult>;
  deleteBill: (id: string) => void;
  markSharePaid: (billId: string) => void; // me: "I've paid my share"
  cancelSharePaid: (billId: string) => void; // me: take that back
  confirmShare: (billId: string, userId: string) => void; // payer: the money arrived
  rejectShare: (billId: string, userId: string) => void; // payer: it hasn't arrived
  undoShare: (billId: string, userId: string) => void; // payer: confirmed by mistake

  memberName: (userId: string) => string;
  userById: (userId: string) => User | undefined;
  balancesOf: (userId: string) => Balance[];
};

const HouseContext = createContext<HouseStore | null>(null);

// Live data for one house. Tagged with the house id so a change of house never shows the old one's data.
type HouseData = {
  houseId: string;
  house: House | null;
  members: User[];
  chores: Chore[];
  expenses: Expense[];
  settlements: Settlement[];
  bills: Bill[];
  billsError: string | null;
  loaded: Partial<Record<'house' | 'members' | 'chores' | 'expenses' | 'settlements' | 'bills', true>>; // first snapshot arrived
};
const emptyHouse = (houseId: string): HouseData => ({
  houseId,
  house: null,
  members: [],
  chores: [],
  expenses: [],
  settlements: [],
  bills: [],
  billsError: null,
  loaded: {},
});
const NO_HOUSE = emptyHouse('');

export function HouseProvider({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [profile, setProfile] = useState<{ uid: string; user: User | null } | null>(null);
  const [data, setData] = useState<HouseData>(emptyHouse(''));

  // Who's logged in. Firebase remembers the session between launches.
  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        setUid(user?.uid ?? null);
        setAuthChecked(true);
      }),
    [],
  );

  // Their profile (name, PayID, which house they're in).
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(usersCol, uid),
      (snap) => setProfile({ uid, user: snap.exists() ? ({ ...snap.data(), id: snap.id } as User) : null }),
      (e) => {
        console.warn('[roomie] profile listener', e);
        setProfile({ uid, user: null });
      },
    );
  }, [uid]);
  const currentUser = uid && profile?.uid === uid ? profile.user : null;

  // Everything in their house, kept live.
  const houseId = currentUser?.houseId ?? null;
  useEffect(() => {
    if (!houseId) return;
    const put = (patch: Partial<Omit<HouseData, 'houseId' | 'loaded'>>) =>
      setData((d) => {
        const base = d.houseId === houseId ? d : emptyHouse(houseId);
        const loadedKeys = Object.keys(patch).filter((k) => k !== 'billsError');
        const loaded = { ...base.loaded, ...Object.fromEntries(loadedKeys.map((k) => [k, true])) };
        return { ...base, ...patch, loaded };
      });
    const warn = (what: string) => (e: Error) => console.warn(`[roomie] ${what} listener`, e);
    const inHouse = (col: typeof choresCol) => query(col, where('houseId', '==', houseId));
    const stops = [
      onSnapshot(
        doc(housesCol, houseId),
        (snap) => put({ house: snap.exists() ? ({ ...snap.data(), id: snap.id } as House) : null }),
        warn('house'),
      ),
      onSnapshot(inHouse(usersCol), (s) => put({ members: s.docs.map((d) => withId<User>(d)) }), warn('members')),
      onSnapshot(inHouse(choresCol), (s) => put({ chores: s.docs.map((d) => withId<Chore>(d)) }), warn('chores')),
      onSnapshot(inHouse(expensesCol), (s) => put({ expenses: s.docs.map((d) => withId<Expense>(d)) }), warn('expenses')),
      onSnapshot(inHouse(settlementsCol), (s) => put({ settlements: s.docs.map((d) => withId<Settlement>(d)) }), warn('settlements')),
      onSnapshot(
        inHouse(billsCol),
        (s) => put({ bills: s.docs.map((d) => withId<Bill>(d)), billsError: null }),
        (e) => {
          warn('bills')(e);
          // Still counts as loaded so the rest of the app works; the Bills tab shows the error.
          put({ bills: [], billsError: friendlyError(e) });
        },
      ),
    ];
    return () => stops.forEach((stop) => stop());
  }, [houseId]);
  const { house, members, chores, expenses, settlements, bills, billsError, loaded } =
    houseId && data.houseId === houseId ? data : NO_HOUSE;
  const houseLoaded = !!(loaded.house && loaded.members && loaded.chores && loaded.expenses && loaded.settlements && loaded.bills);

  // Wait for the saved session and profile only on launch, so the splash screen can send people
  // straight to the right place. After that, never blank the app (it would reset navigation).
  const ready = authChecked && (!uid || profile?.uid === uid);
  const [booted, setBooted] = useState(false);
  if (ready && !booted) setBooted(true);

  const value = useMemo<HouseStore>(() => {
    const me = currentUser?.id ?? '';
    const hid = house?.id ?? '';
    const isAdmin = !!house && house.adminId === me;
    const houseExpenses = [...expenses].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const balancesOf = (userId: string) => balancesFor(userId, houseExpenses, settlements);
    // The current user always appears, even before the members query has caught up.
    const people = members.some((m) => m.id === me) || !currentUser ? members : [...members, currentUser];
    const houseMembers = people.filter((u) => house?.members.includes(u.id));

    // Takes someone out of the house and every chore rotation, all in one batch.
    // If it was their turn, the chore passes to the next person (or the admin).
    const moveUserOut = (userId: string) => {
      if (!house) return Promise.resolve();
      const batch = writeBatch(db);
      batch.update(doc(housesCol, hid), { members: arrayRemove(userId) });
      batch.update(doc(usersCol, userId), { houseId: null });
      for (const c of chores) {
        if (!c.rotation.includes(userId) && c.assignedTo !== userId) continue;
        const rotation = c.rotation.filter((id) => id !== userId);
        let assignedTo = c.assignedTo;
        if (c.assignedTo === userId && !c.isDone) {
          const i = c.rotation.indexOf(userId);
          assignedTo = rotation.length ? rotation[Math.max(i, 0) % rotation.length] : house.adminId;
        }
        batch.update(doc(choresCol, c.id), { rotation, assignedTo });
      }
      return batch.commit();
    };

    return {
      currentUser,
      house,
      houseLoaded,
      isAdmin,
      members: houseMembers,
      chores,
      expenses: houseExpenses,
      settlements,
      balances: balancesOf(me),
      bills: sortBills(bills),
      billsError,

      signIn: async (email, password) => {
        try {
          const cred = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
          const ref = doc(usersCol, cred.user.uid);
          const snap = await getDoc(ref);
          if (snap.exists()) return { ...snap.data(), id: snap.id } as User;
          // Account exists but its profile never got saved (e.g. the app closed mid sign-up): make one now.
          const profile = { name: cred.user.email?.split('@')[0] ?? 'Housemate', email: cred.user.email ?? '', photoUrl: null, payId: null, houseId: null };
          await setDoc(ref, profile);
          return { ...profile, id: cred.user.uid };
        } catch (e) {
          throw new Error(friendlyError(e));
        }
      },
      signUp: async (name, email, password) => {
        try {
          const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
          const profile: Omit<User, 'id'> = { name: name.trim(), email: cred.user.email ?? email, photoUrl: null, payId: null, houseId: null };
          await setDoc(doc(usersCol, cred.user.uid), profile);
        } catch (e) {
          throw new Error(friendlyError(e));
        }
      },
      signOut: () => inBackground('log out', firebaseSignOut(auth)),
      setPayId: (payId) => inBackground('save your PayID', updateDoc(doc(usersCol, me), { payId: payId.trim() || null })),

      // Whoever creates the house becomes its admin. The invite code gets its own document so people
      // can look a code up without being able to browse every house.
      createHouse: async (name) => {
        if (!currentUser) throw new Error('Log in first');
        for (let attempt = 0; ; attempt++) {
          const code = makeInviteCode();
          const houseRef = doc(housesCol);
          const batch = writeBatch(db);
          batch.set(houseRef, { name: name.trim(), inviteCode: code, adminId: me, members: [me] });
          batch.set(inviteRef(code), { houseId: houseRef.id });
          batch.update(doc(usersCol, me), { houseId: houseRef.id });
          try {
            await batch.commit();
            return;
          } catch (e) {
            // A clash with an existing code is refused by the rules; try a fresh code a couple of times.
            if (attempt >= 2) throw new Error(friendlyError(e));
          }
        }
      },
      joinHouse: async (code) => {
        if (!currentUser) throw new Error('Log in first');
        const clean = code.trim().toUpperCase();
        try {
          const invite = await getDoc(inviteRef(clean));
          if (!invite.exists()) return false;
          const target = invite.data().houseId as string;
          const batch = writeBatch(db);
          // joinCode proves to the security rules that this person knows the house's current code.
          batch.update(doc(usersCol, me), { houseId: target, joinCode: clean });
          batch.update(doc(housesCol, target), { members: arrayUnion(me) });
          await batch.commit();
          return true;
        } catch (e) {
          throw new Error(friendlyError(e));
        }
      },

      addChore: (data) => {
        if (!isAdmin) return;
        inBackground('add the chore', addDoc(choresCol, { ...data, houseId: hid, isDone: false, lastDoneBy: null }));
      },
      updateChore: (id, patch) => {
        if (!isAdmin) return;
        const { houseId: _h, ...changes } = withoutId(patch);
        inBackground('save the chore', updateDoc(doc(choresCol, id), changes));
      },
      deleteChore: (id) => {
        if (!isAdmin) return;
        inBackground('delete the chore', deleteDoc(doc(choresCol, id)));
      },
      removeMember: (userId) => {
        if (!isAdmin || userId === me) return;
        inBackground('remove them', moveUserOut(userId));
      },
      makeAdmin: (userId) => {
        if (!isAdmin || !house?.members.includes(userId)) return;
        inBackground('change the admin', updateDoc(doc(housesCol, hid), { adminId: userId }));
      },
      newInviteCode: () => {
        if (!isAdmin || !house) return;
        const code = makeInviteCode();
        const batch = writeBatch(db);
        batch.delete(inviteRef(house.inviteCode));
        batch.set(inviteRef(code), { houseId: hid });
        batch.update(doc(housesCol, hid), { inviteCode: code });
        inBackground('make a new code', batch.commit());
      },

      // One-off chores tick off. Repeating chores pass to the next person in the rotation.
      completeChore: (id) => {
        const c = chores.find((x) => x.id === id);
        if (!c) return;
        const patch = c.repeat === 'none' ? { isDone: true, lastDoneBy: c.assignedTo } : { ...nextTurn(c), lastDoneBy: c.assignedTo };
        inBackground('tick off the chore', updateDoc(doc(choresCol, id), patch));
      },
      reopenChore: (id) => inBackground('reopen the chore', updateDoc(doc(choresCol, id), { isDone: false })),
      leaveHouse: () => {
        if (!currentUser || isAdmin) return;
        inBackground('leave the house', moveUserOut(me));
      },

      // A purchase is two documents written together: the expense (with a small thumbnail) and
      // its full receipt photo in receipts/{same id}. See lib/receipt.ts for how photos are shrunk.
      addExpense: async ({ title, amount, splitBetween, newPhoto }) => {
        if (!currentUser || !house) throw new Error('Join a house first');
        if (!newPhoto) throw new Error('Attach a photo of the receipt');
        const photo = await shrinkPhoto(newPhoto);
        const ref = doc(expensesCol);
        const batch = writeBatch(db);
        batch.set(ref, {
          houseId: hid,
          title,
          amount,
          splitBetween,
          paidBy: me,
          createdAt: new Date().toISOString(),
          receiptThumb: photo.thumb,
        });
        batch.set(doc(receiptsCol, ref.id), receiptDoc(hid, me, photo));
        return commitOrQueue('save the purchase', batch);
      },
      updateExpense: async (id, { title, amount, splitBetween, newPhoto }) => {
        const existing = expenses.find((e) => e.id === id);
        if (!existing || existing.paidBy !== me) throw new Error('Only the person who paid can edit this purchase');
        const batch = writeBatch(db);
        const changes: Record<string, unknown> = { title, amount, splitBetween };
        if (newPhoto) {
          const photo = await shrinkPhoto(newPhoto);
          changes.receiptThumb = photo.thumb;
          changes.receiptUrl = deleteField(); // older purchases kept the photo on the expense itself
          batch.set(doc(receiptsCol, id), receiptDoc(existing.houseId, me, photo));
        }
        batch.update(doc(expensesCol, id), changes);
        return commitOrQueue('save the purchase', batch);
      },
      deleteExpense: (id) => {
        const existing = expenses.find((e) => e.id === id);
        if (!existing || existing.paidBy !== me) return;
        const batch = writeBatch(db);
        batch.delete(doc(expensesCol, id));
        if (existing.receiptThumb) batch.delete(doc(receiptsCol, id));
        inBackground('delete the purchase', batch.commit());
      },

      // The app never moves money: the payer transfers via PayID, then the receiver confirms.
      recordPayment: (toUser, amount) =>
        inBackground(
          'record the payment',
          addDoc(settlementsCol, { houseId: hid, fromUser: me, toUser, amount, status: 'pending', createdAt: new Date().toISOString() }),
        ),
      confirmPayment: (settlementId) => {
        if (!settlements.some((s) => s.id === settlementId && s.toUser === me)) return;
        inBackground('confirm the payment', updateDoc(doc(settlementsCol, settlementId), { status: 'confirmed' }));
      },
      rejectPayment: (settlementId) => {
        if (!settlements.some((s) => s.id === settlementId && (s.toUser === me || s.fromUser === me))) return;
        inBackground('cancel the payment', deleteDoc(doc(settlementsCol, settlementId)));
      },

      // ---------- Household bills (v1.1) ----------
      // Shares change with arrayUnion/arrayRemove, so two housemates tapping at the same time
      // never overwrite each other. firestore.rules checks each person only touches their own share.
      addBill: async (input) => {
        if (!currentUser || !house) throw new Error('Join a house first');
        const amount = parseAmount(input.amountText);
        if (amount === null) throw new Error('Enter the bill amount');
        const batch = writeBatch(db);
        batch.set(doc(billsCol), {
          houseId: hid,
          title: input.title.trim(),
          description: input.description.trim(),
          category: input.category,
          amount,
          billDate: input.billDate,
          dueDate: input.dueDate,
          paidBy: input.paidBy,
          splitBetween: input.splitBetween,
          pendingShares: [],
          paidShares: [],
          createdBy: me,
          createdAt: new Date().toISOString(),
        });
        return commitOrQueue('save the bill', batch, 15_000);
      },
      updateBill: async (id, input) => {
        const existing = bills.find((b) => b.id === id);
        if (!existing || (existing.createdBy !== me && existing.paidBy !== me)) {
          throw new Error('Only the person who added or paid this bill can edit it');
        }
        const amount = parseAmount(input.amountText);
        if (amount === null) throw new Error('Enter the bill amount');
        const changes: Record<string, unknown> = {
          title: input.title.trim(),
          description: input.description.trim(),
          category: input.category,
          billDate: input.billDate,
          dueDate: input.dueDate,
        };
        // Money fields only change while nobody has paid (see moneyLocked in bills.ts).
        if (!existing.paidShares.length && !existing.pendingShares.length) {
          Object.assign(changes, { amount, paidBy: input.paidBy, splitBetween: input.splitBetween });
        }
        const batch = writeBatch(db);
        batch.update(doc(billsCol, id), changes);
        return commitOrQueue('save the bill', batch, 15_000);
      },
      deleteBill: (id) => {
        const existing = bills.find((b) => b.id === id);
        if (!existing || (existing.createdBy !== me && existing.paidBy !== me) || existing.paidShares.length) return;
        inBackground('delete the bill', deleteDoc(doc(billsCol, id)));
      },
      markSharePaid: (billId) =>
        inBackground('mark your share as paid', updateDoc(doc(billsCol, billId), { pendingShares: arrayUnion(me) })),
      cancelSharePaid: (billId) =>
        inBackground('update your share', updateDoc(doc(billsCol, billId), { pendingShares: arrayRemove(me) })),
      confirmShare: (billId, userId) =>
        inBackground(
          'confirm the payment',
          updateDoc(doc(billsCol, billId), { pendingShares: arrayRemove(userId), paidShares: arrayUnion(userId) }),
        ),
      rejectShare: (billId, userId) =>
        inBackground('update the bill', updateDoc(doc(billsCol, billId), { pendingShares: arrayRemove(userId) })),
      undoShare: (billId, userId) =>
        inBackground('update the bill', updateDoc(doc(billsCol, billId), { paidShares: arrayRemove(userId) })),

      memberName: (userId) => people.find((u) => u.id === userId)?.name ?? 'Former housemate',
      userById: (userId) => people.find((u) => u.id === userId),
      balancesOf,
    };
  }, [currentUser, house, houseLoaded, members, chores, expenses, settlements, bills, billsError]);

  if (!booted && !ready) return null;

  return <HouseContext.Provider value={value}>{children}</HouseContext.Provider>;
}

export function useHouse() {
  const ctx = useContext(HouseContext);
  if (!ctx) throw new Error('useHouse must be used inside HouseProvider');
  return ctx;
}

export const firstName = (name: string) => name.split(' ')[0];

// The full receipt photo for one purchase, loaded only when a screen asks for it.
// Older purchases (saved before receipts had their own collection) fall back to receiptUrl.
export function useReceipt(expense: Expense | undefined) {
  const id = expense?.id ?? null;
  const hasOwnDoc = !!expense?.receiptThumb;
  const [state, setState] = useState<{ id: string; receipt: Receipt | null; failed: boolean } | null>(null);

  useEffect(() => {
    if (!id || !hasOwnDoc) return;
    return onSnapshot(
      doc(receiptsCol, id),
      (snap) => setState({ id, receipt: snap.exists() ? ({ ...snap.data(), id: snap.id } as Receipt) : null, failed: false }),
      (e) => {
        console.warn('[roomie] receipt listener', e);
        setState({ id, receipt: null, failed: true });
      },
    );
  }, [id, hasOwnDoc]);

  if (!expense) return { image: null, preview: null, loading: false, failed: false };
  if (!hasOwnDoc) return { image: expense.receiptUrl ?? null, preview: expense.receiptUrl ?? null, loading: false, failed: false };
  const current = state?.id === expense.id ? state : null;
  return {
    image: current?.receipt?.image ?? null, // full photo, once downloaded
    preview: current?.receipt?.image ?? expense.receiptThumb, // best photo available right now
    loading: !current,
    failed: !!current?.failed,
  };
}
