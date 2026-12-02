// Creates (or resets) the class-demo house in Firebase:
//   RoshanHome, invite code RSH482, with Roshan (admin), Mek and Zing, password 123456,
//   plus their chores, purchases and the pending payment.
//
// Run from the RoomieApp folder:   npm run seed
//
// It needs nothing but the .env config: it signs in as each demo person and makes the same
// writes the app makes, so it also goes through (and checks) the security rules.
// Running it again resets the demo house: chores, purchases and payments go back to the sample
// data, the invite code goes back to RSH482, and anyone who joined live is moved out.

import { readFileSync } from 'node:fs';

import { deleteApp, initializeApp } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
if (!config.apiKey || !config.projectId) {
  console.error('Firebase config missing. Fill in .env (see .env.example) and run with: npm run seed');
  process.exit(1);
}

// ---- Dates, same rules as src/store/dates.ts (local time, YYYY-MM-DD) ----
const DAY = 86400000;
const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = new Date();
today.setHours(0, 0, 0, 0);
const isoInDays = (n) => toISO(new Date(today.getTime() + n * DAY));
const daysUntilSunday = () => (7 - today.getDay()) % 7 || 7;
const daysAgo = (n) => new Date(Date.now() - n * DAY).toISOString();

// ---- Demo people ----
const HOUSE_ID = 'demo-roshanhome';
const CODE = 'RSH482';
const PASSWORD = '123456';
const people = {
  roshan: { name: 'Roshan Bastakoti', email: 'roshan@gmail.com', payId: '0412 555 019' },
  mek: { name: 'Mek', email: 'mek@gmail.com', payId: 'mek@gmail.com' },
  zing: { name: 'Zing', email: 'zing@gmail.com', payId: null },
};

// Each person gets their own Firebase app instance so all three can be signed in at once.
async function signInAs(key) {
  const p = people[key];
  const app = initializeApp(config, key);
  const auth = getAuth(app);
  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, p.email, PASSWORD);
  } catch (e) {
    if (e.code !== 'auth/invalid-credential' && e.code !== 'auth/user-not-found') throw e;
    try {
      cred = await createUserWithEmailAndPassword(auth, p.email, PASSWORD);
      console.log(`  created account ${p.email}`);
    } catch (e2) {
      if (e2.code === 'auth/email-already-in-use') {
        throw new Error(`${p.email} exists with a different password. Delete it in Firebase console → Authentication → Users, then run again.`);
      }
      throw e2;
    }
  }
  const db = getFirestore(app);
  const uid = cred.user.uid;
  const profile = await getDoc(doc(db, 'users', uid));
  if (!profile.exists()) await setDoc(doc(db, 'users', uid), { name: p.name, email: p.email, photoUrl: null, payId: null, houseId: null });
  return { ...p, key, app, db, uid, houseId: profile.exists() ? profile.data().houseId : null };
}

const tryGet = (ref) => getDoc(ref).catch((e) => (e.code === 'permission-denied' ? null : Promise.reject(e)));
const joinBatch = (u, code) => {
  const b = writeBatch(u.db);
  b.update(doc(u.db, 'users', u.uid), { houseId: HOUSE_ID, joinCode: code });
  b.update(doc(u.db, 'houses', HOUSE_ID), { members: arrayUnion(u.uid) });
  return b.commit();
};

async function main() {
  console.log(`Seeding demo house in ${config.projectId}…`);
  const R = await signInAs('roshan');
  const M = await signInAs('mek');
  const Z = await signInAs('zing');
  const demo = [R, M, Z];
  const demoIds = demo.map((u) => u.uid);

  // 1. Find the house as whichever demo person can still see it.
  let house = null;
  for (const u of demo) {
    const snap = await tryGet(doc(u.db, 'houses', HOUSE_ID));
    if (snap?.exists()) {
      house = snap.data();
      break;
    }
  }

  if (!house) {
    const exists = await tryGet(doc(R.db, 'invites', CODE));
    if (exists?.exists() && exists.data().houseId !== HOUSE_ID) throw new Error(`Invite code ${CODE} is used by another house.`);
    const b = writeBatch(R.db);
    b.set(doc(R.db, 'houses', HOUSE_ID), { name: 'RoshanHome', inviteCode: CODE, adminId: R.uid, members: [R.uid] });
    b.set(doc(R.db, 'invites', CODE), { houseId: HOUSE_ID });
    b.update(doc(R.db, 'users', R.uid), { houseId: HOUSE_ID });
    await b.commit().catch((e) => {
      throw new Error(`Couldn't create the demo house (${e.code}). If it exists but none of the demo people are in it, delete houses/${HOUSE_ID} in the Firebase console and run again.`);
    });
    house = { inviteCode: CODE, adminId: R.uid, members: [R.uid] };
    console.log('  created house RoshanHome');
  }

  // 2. Roshan back in the house and back as admin.
  if (!house.members.includes(R.uid)) {
    await joinBatch(R, house.inviteCode);
    house.members.push(R.uid);
  }
  if (house.adminId !== R.uid) {
    const admin = demo.find((u) => u.uid === house.adminId);
    if (!admin) throw new Error('The demo house admin is not a demo account; hand admin back to Roshan in the app first.');
    await updateDoc(doc(admin.db, 'houses', HOUSE_ID), { adminId: R.uid });
  }

  // 3. Invite code back to RSH482.
  if (house.inviteCode !== CODE) {
    const b = writeBatch(R.db);
    b.delete(doc(R.db, 'invites', house.inviteCode));
    b.set(doc(R.db, 'invites', CODE), { houseId: HOUSE_ID });
    b.update(doc(R.db, 'houses', HOUSE_ID), { inviteCode: CODE });
    await b.commit();
    console.log(`  invite code reset to ${CODE}`);
  }

  // 4. Mek and Zing in the house.
  for (const u of [M, Z]) {
    if (!house.members.includes(u.uid)) await joinBatch(u, CODE);
  }

  // 5. Clear old chores, purchases and payments.
  const inHouse = (u, col) => getDocs(query(collection(u.db, col), where('houseId', '==', HOUSE_ID)));
  const chores = await inHouse(R, 'chores');
  await Promise.all(chores.docs.map((d) => deleteDoc(d.ref)));
  const expenses = await inHouse(R, 'expenses');
  const leftovers = [];
  for (const d of expenses.docs) {
    const payer = demo.find((u) => u.uid === d.data().paidBy);
    if (!payer) {
      leftovers.push(d.data().title);
      continue;
    }
    // A purchase and its receipt photo are removed together (the rules require it).
    const b = writeBatch(payer.db);
    b.delete(doc(payer.db, 'expenses', d.id));
    if (d.data().receiptThumb) b.delete(doc(payer.db, 'receipts', d.id));
    await b.commit();
  }
  const settlements = await inHouse(R, 'settlements');
  for (const d of settlements.docs) {
    const s = d.data();
    const side = demo.find((u) => u.uid === s.fromUser || u.uid === s.toUser);
    if (side) await deleteDoc(doc(side.db, 'settlements', d.id));
  }

  // 6. Move out anyone who joined live (e.g. the 4th person from the demo).
  const current = (await getDoc(doc(R.db, 'houses', HOUSE_ID))).data();
  const extras = current.members.filter((id) => !demoIds.includes(id));
  for (const id of extras) {
    const b = writeBatch(R.db);
    b.update(doc(R.db, 'houses', HOUSE_ID), { members: arrayRemove(id) });
    b.update(doc(R.db, 'users', id), { houseId: null });
    await b.commit();
  }
  if (extras.length) console.log(`  moved ${extras.length} extra member(s) out of the house`);

  // 7. Profiles.
  for (const u of demo) await updateDoc(doc(u.db, 'users', u.uid), { name: u.name, email: u.email, payId: u.payId, photoUrl: null });

  // 8. Sample data.
  const [r, m, z] = demoIds;
  const everyone = [r, m, z];
  const sunday = isoInDays(daysUntilSunday());
  const choreList = [
    { id: 'demo-c1', title: 'Red bin out (general waste)', assignedTo: r, isDone: false, dueDate: sunday, repeat: 'weekly', rotation: everyone, lastDoneBy: z },
    { id: 'demo-c2', title: 'Yellow bin out (recycling)', assignedTo: m, isDone: false, dueDate: sunday, repeat: 'fortnightly', rotation: everyone, lastDoneBy: r },
    { id: 'demo-c3', title: 'Clean the bathroom', assignedTo: z, isDone: false, dueDate: isoInDays(1), repeat: 'weekly', rotation: [m, z, r], lastDoneBy: m },
    { id: 'demo-c4', title: 'Wipe kitchen benches', assignedTo: r, isDone: false, dueDate: isoInDays(2), repeat: 'weekly', rotation: everyone, lastDoneBy: z },
    { id: 'demo-c5', title: 'Mop the hallway', assignedTo: m, isDone: false, dueDate: isoInDays(-1), repeat: 'none', rotation: [], lastDoneBy: null },
    { id: 'demo-c6', title: 'Defrost the freezer', assignedTo: z, isDone: true, dueDate: isoInDays(-3), repeat: 'none', rotation: [], lastDoneBy: z },
  ];
  for (const { id, ...c } of choreList) await setDoc(doc(R.db, 'chores', id), { ...c, houseId: HOUSE_ID });

  // Balances: Roshan owes Mek $52.20, Zing owes Roshan $32.34 (sent, waiting for Roshan's "Got it"),
  // Zing owes Mek $52.54.
  const expenseList = [
    { id: 'demo-e1', by: R, title: 'Woolies groceries', amount: 90, splitBetween: everyone, createdAt: daysAgo(0) },
    { id: 'demo-e2', by: M, title: 'Electricity bill', amount: 246.6, splitBetween: everyone, createdAt: daysAgo(2) },
    { id: 'demo-e3', by: R, title: 'Pizza night', amount: 64, splitBetween: [r, z], createdAt: daysAgo(3) },
    { id: 'demo-e4', by: Z, title: 'Internet (October)', amount: 89, splitBetween: everyone, createdAt: daysAgo(5) },
  ];
  // Each purchase is saved with its receipt photo, the same way the app does (see src/lib/receipt.ts).
  const photo = (file) => `data:image/jpeg;base64,${readFileSync(new URL(`./demo-receipts/${file}`, import.meta.url)).toString('base64')}`;
  for (const { id, by, ...e } of expenseList) {
    const image = photo(`${id}.jpg`);
    const b = writeBatch(by.db);
    b.set(doc(by.db, 'expenses', id), { ...e, houseId: HOUSE_ID, paidBy: by.uid, receiptThumb: photo(`${id}-thumb.jpg`) });
    b.set(doc(by.db, 'receipts', id), {
      houseId: HOUSE_ID,
      paidBy: by.uid,
      image,
      width: 600,
      height: 900,
      bytes: Math.floor(((image.length - 23) * 3) / 4),
      uploadedAt: e.createdAt,
    });
    await b.commit();
  }
  await setDoc(doc(Z.db, 'settlements', 'demo-s1'), {
    houseId: HOUSE_ID, fromUser: z, toUser: r, amount: 32.34, status: 'pending', createdAt: daysAgo(0),
  });

  console.log(`Done. House "RoshanHome" (code ${CODE}): ${demo.map((u) => u.email).join(', ')}; password ${PASSWORD}.`);
  if (leftovers.length) console.log(`Note: purchases by people who moved out were left in place: ${leftovers.join(', ')}`);
  await Promise.all(demo.map((u) => deleteApp(u.app)));
}

main().catch((e) => {
  console.error('Seed failed:', e.message ?? e);
  process.exit(1);
});
