// Security-rules tests for Roomie, run against the local Firebase Emulator Suite (never the live project).
//
//   npm run test:rules
//
// That runs `firebase emulators:exec` with the offline "demo-roomie-itpm" project, which starts the Auth and
// Firestore emulators with firestore.rules, runs this file, and shuts them down. Each check signs in as a
// different person and tries a real write or read with the Firebase client SDK (the same SDK the app uses),
// then compares the result with what the rules should allow. Exit code 1 if any check fails.

import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

const PROJECT = process.env.GCLOUD_PROJECT || 'demo-roomie-itpm';
if (!PROJECT.startsWith('demo-')) {
  console.error('Refusing to run: rules tests only run against an offline demo- emulator project.');
  process.exit(1);
}
const config = { apiKey: 'fake-api-key', projectId: PROJECT, authDomain: `${PROJECT}.firebaseapp.com` };

const apps = [];
async function person(key) {
  const app = initializeApp(config, key);
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8180);
  const cred = await createUserWithEmailAndPassword(auth, `${key}-${Date.now()}@test.roomie`, 'password123');
  const uid = cred.user.uid;
  await setDoc(doc(db, 'users', uid), { name: key, email: cred.user.email, photoUrl: null, payId: null, houseId: null });
  return { key, db, uid };
}

const results = [];
async function expectResult(id, area, description, expected, attempt) {
  let outcome;
  try {
    await attempt();
    outcome = 'allowed';
  } catch (e) {
    outcome = e?.code === 'permission-denied' ? 'denied' : `error: ${e?.code ?? e?.message}`;
  }
  const pass = outcome === expected;
  results.push({ id, area, description, expected, outcome, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${id.padEnd(5)} ${description}  (expected ${expected}, got ${outcome})`);
}
const allow = (id, area, d, fn) => expectResult(id, area, d, 'allowed', fn);
const deny = (id, area, d, fn) => expectResult(id, area, d, 'denied', fn);

async function main() {
  const A = await person('roshan'); // admin, pays most bills
  const B = await person('mek');
  const C = await person('zing');
  const D = await person('outsider'); // lives in another house

  // House H with A (admin), B and C, created and joined exactly as the app does it.
  const H = 'house-test';
  const CODE = 'TST123';
  {
    const b = writeBatch(A.db);
    b.set(doc(A.db, 'houses', H), { name: 'Test House', inviteCode: CODE, adminId: A.uid, members: [A.uid] });
    b.set(doc(A.db, 'invites', CODE), { houseId: H });
    b.update(doc(A.db, 'users', A.uid), { houseId: H });
    await b.commit();
  }
  for (const u of [B, C]) {
    const b = writeBatch(u.db);
    b.update(doc(u.db, 'users', u.uid), { houseId: H, joinCode: CODE });
    b.update(doc(u.db, 'houses', H), { members: arrayUnion(u.uid) });
    await b.commit();
  }
  {
    const b = writeBatch(D.db);
    b.set(doc(D.db, 'houses', 'house-other'), { name: 'Other', inviteCode: 'OTH999', adminId: D.uid, members: [D.uid] });
    b.set(doc(D.db, 'invites', 'OTH999'), { houseId: 'house-other' });
    b.update(doc(D.db, 'users', D.uid), { houseId: 'house-other' });
    await b.commit();
  }

  const bill = (over = {}) => ({
    houseId: H,
    title: 'Electricity (Sep–Nov)',
    description: 'AGL quarterly bill',
    category: 'electricity',
    amount: 120,
    billDate: '2026-11-28',
    dueDate: '2026-12-05',
    paidBy: A.uid,
    splitBetween: [A.uid, B.uid, C.uid],
    pendingShares: [],
    paidShares: [],
    createdBy: A.uid,
    createdAt: new Date().toISOString(),
    ...over,
  });
  const ref = (u, id) => doc(u.db, 'bills', id);
  const B1 = 'bill-1';

  // ---------- Creating bills ----------
  await allow('B01', 'Bills: create', 'Housemate adds a valid $120 bill split 3 ways', () => setDoc(ref(A, B1), bill()));
  await deny('B02', 'Bills: validation', 'Amount of $0 is refused', () => setDoc(ref(A, 'x1'), bill({ amount: 0 })));
  await deny('B03', 'Bills: validation', 'Negative amount is refused', () => setDoc(ref(A, 'x2'), bill({ amount: -40 })));
  await deny('B04', 'Bills: validation', 'Amount over $100,000 is refused', () => setDoc(ref(A, 'x3'), bill({ amount: 100001 })));
  await deny('B05', 'Bills: validation', 'Amount stored as text is refused', () => setDoc(ref(A, 'x4'), bill({ amount: '120' })));
  await deny('B06', 'Bills: validation', 'Empty title is refused', () => setDoc(ref(A, 'x5'), bill({ title: '' })));
  await deny('B07', 'Bills: validation', 'Title over 80 characters is refused', () => setDoc(ref(A, 'x6'), bill({ title: 'x'.repeat(81) })));
  await deny('B08', 'Bills: validation', 'Notes over 300 characters are refused', () => setDoc(ref(A, 'x7'), bill({ description: 'x'.repeat(301) })));
  await deny('B09', 'Bills: validation', 'Due date before the bill date is refused', () => setDoc(ref(A, 'x8'), bill({ dueDate: '2026-11-01' })));
  await deny('B10', 'Bills: validation', 'Badly formatted date is refused', () => setDoc(ref(A, 'x9'), bill({ billDate: '28/11/2026' })));
  await deny('B11', 'Bills: validation', 'Unknown category is refused', () => setDoc(ref(A, 'x10'), bill({ category: 'pizza' })));
  await deny('B12', 'Bills: validation', 'Empty split is refused', () => setDoc(ref(A, 'x11'), bill({ splitBetween: [] })));
  await deny('B13', 'Bills: validation', 'Missing field (no dueDate) is refused', () => {
    const { dueDate: _d, ...rest } = bill();
    return setDoc(ref(A, 'x12'), rest);
  });
  await deny('B14', 'Bills: validation', 'Unexpected extra field is refused', () => setDoc(ref(A, 'x13'), bill({ hacked: true })));
  await deny('B15', 'Bills: relationships', 'Split with someone from another house is refused', () =>
    setDoc(ref(A, 'x14'), bill({ splitBetween: [A.uid, D.uid] })),
  );
  await deny('B16', 'Bills: relationships', 'Payer from another house is refused', () => setDoc(ref(A, 'x15'), bill({ paidBy: D.uid })));
  await deny('B17', 'Bills: relationships', 'Pretending someone else created the bill is refused', () =>
    setDoc(ref(A, 'x16'), bill({ createdBy: B.uid })),
  );
  await deny('B18', 'Bills: integrity', 'A new bill that already has paid shares is refused', () =>
    setDoc(ref(A, 'x17'), bill({ paidShares: [B.uid] })),
  );
  await deny('B19', 'Bills: access', 'Someone outside the house cannot add a bill to it', () =>
    setDoc(ref(D, 'x18'), bill({ paidBy: D.uid, createdBy: D.uid, splitBetween: [D.uid] })),
  );

  // ---------- Reading ----------
  await allow('B20', 'Bills: access', 'Housemate reads a bill in their house', () => getDoc(ref(B, B1)));
  await deny('B21', 'Bills: access', 'Outsider cannot read the bill', () => getDoc(ref(D, B1)));
  await deny('B22', 'Bills: access', 'Outsider cannot list the house’s bills', () =>
    getDocs(query(collection(D.db, 'bills'), where('houseId', '==', H))),
  );
  await allow('B23', 'Bills: access', 'Housemate lists their house’s bills', () =>
    getDocs(query(collection(C.db, 'bills'), where('houseId', '==', H))),
  );

  // ---------- Share status ----------
  await allow('B24', 'Bills: shares', 'Mek says he paid his own share (pending)', () =>
    updateDoc(ref(B, B1), { pendingShares: arrayUnion(B.uid) }),
  );
  await deny('B25', 'Bills: shares', 'Mek cannot mark Zing’s share as paid', () => updateDoc(ref(B, B1), { pendingShares: arrayUnion(C.uid) }));
  await deny('B26', 'Bills: shares', 'Mek cannot confirm his own share (only the payer can)', () =>
    updateDoc(ref(B, B1), { pendingShares: arrayRemove(B.uid), paidShares: arrayUnion(B.uid) }),
  );
  await deny('B27', 'Bills: shares', 'Zing cannot skip straight to paid', () => updateDoc(ref(C, B1), { paidShares: arrayUnion(C.uid) }));
  await allow('B28', 'Bills: shares', 'Payer Roshan confirms Mek’s share', () =>
    updateDoc(ref(A, B1), { pendingShares: arrayRemove(B.uid), paidShares: arrayUnion(B.uid) }),
  );
  await deny('B29', 'Bills: integrity', 'Payer cannot list himself as owing/paid (no double counting)', () =>
    updateDoc(ref(A, B1), { paidShares: arrayUnion(A.uid) }),
  );
  await allow('B30', 'Bills: shares', 'Zing says she paid, then takes it back', async () => {
    await updateDoc(ref(C, B1), { pendingShares: arrayUnion(C.uid) });
    await updateDoc(ref(C, B1), { pendingShares: arrayRemove(C.uid) });
  });
  await deny('B31', 'Bills: shares', 'Zing cannot “take back” a payment she never marked', () =>
    updateDoc(ref(C, B1), { pendingShares: arrayRemove(C.uid) }),
  );

  // ---------- Editing and deleting ----------
  await deny('B32', 'Bills: editing', 'A housemate who neither created nor paid cannot edit', () => updateDoc(ref(B, B1), { title: 'Changed' }));
  await deny('B33', 'Bills: integrity', 'Amount is locked once a share is paid', () => updateDoc(ref(A, B1), { amount: 150 }));
  await deny('B34', 'Bills: integrity', 'Split is locked once a share is paid', () => updateDoc(ref(A, B1), { splitBetween: [A.uid, B.uid] }));
  await allow('B35', 'Bills: editing', 'Payer can still fix the title, notes and due date', () =>
    updateDoc(ref(A, B1), { title: 'Electricity (Sep–Nov) – AGL', description: 'Paid online', dueDate: '2026-12-10' }),
  );
  await deny('B36', 'Bills: editing', 'Moving the house of a bill is refused', () => updateDoc(ref(A, B1), { houseId: 'house-other' }));
  await deny('B37', 'Bills: integrity', 'A bill with confirmed payments cannot be deleted', () => deleteDoc(ref(A, B1)));

  const B2 = 'bill-2'; // Roshan records the internet bill that Mek paid
  await allow('B38', 'Bills: create', 'Housemate records a bill someone else paid', () =>
    setDoc(ref(A, B2), bill({ title: 'Internet (December)', category: 'internet', amount: 89, paidBy: B.uid })),
  );
  await allow('B39', 'Bills: editing', 'Creator changes the amount while nobody has paid', () => updateDoc(ref(A, B2), { amount: 89.99 }));
  await deny('B40', 'Bills: shares', 'Creator who is not the payer cannot confirm shares', () =>
    updateDoc(ref(A, B2), { paidShares: arrayUnion(C.uid) }),
  );
  await allow('B41', 'Bills: shares', 'Payer Mek marks Zing’s share paid (cash)', () => updateDoc(ref(B, B2), { paidShares: arrayUnion(C.uid) }));
  await allow('B42', 'Bills: shares', 'Payer Mek undoes it', () => updateDoc(ref(B, B2), { paidShares: arrayRemove(C.uid) }));
  await deny('B43', 'Bills: editing', 'Zing (not creator or payer) cannot delete it', () => deleteDoc(ref(C, B2)));
  await allow('B44', 'Bills: editing', 'Creator deletes a bill with no confirmed payments', () => deleteDoc(ref(A, B2)));

  // ---------- Regression: rules from the original Roomie still hold ----------
  await deny('R01', 'Regression', 'Purchase without a receipt photo is refused', () =>
    setDoc(doc(A.db, 'expenses', 'e1'), {
      houseId: H, title: 'Groceries', amount: 30, paidBy: A.uid, splitBetween: [A.uid, B.uid], createdAt: new Date().toISOString(), receiptThumb: null,
    }),
  );
  await deny('R02', 'Regression', 'Outsider cannot read another house', () => getDoc(doc(D.db, 'houses', H)));
  await deny('R03', 'Regression', 'Non-admin cannot add a chore', () =>
    setDoc(doc(B.db, 'chores', 'c1'), { houseId: H, title: 'Bins', assignedTo: B.uid, isDone: false, dueDate: '2026-12-07', repeat: 'none', rotation: [], lastDoneBy: null }),
  );
  await allow('R04', 'Regression', 'Admin adds a chore', () =>
    setDoc(doc(A.db, 'chores', 'c1'), { houseId: H, title: 'Bins', assignedTo: B.uid, isDone: false, dueDate: '2026-12-07', repeat: 'none', rotation: [], lastDoneBy: null }),
  );
  await deny('R05', 'Regression', 'Joining a house with the wrong invite code is refused', () => {
    const b = writeBatch(D.db);
    b.update(doc(D.db, 'users', D.uid), { houseId: H, joinCode: 'WRONG1' });
    b.update(doc(D.db, 'houses', H), { members: arrayUnion(D.uid) });
    return b.commit();
  });
  await allow('R06', 'Regression', 'Recording a payment (settlement) to a housemate', () =>
    setDoc(doc(C.db, 'settlements', 's1'), { houseId: H, fromUser: C.uid, toUser: A.uid, amount: 10, status: 'pending', createdAt: new Date().toISOString() }),
  );
  await deny('R07', 'Regression', 'The sender cannot confirm their own payment', () => updateDoc(doc(C.db, 'settlements', 's1'), { status: 'confirmed' }));
  await allow('R08', 'Regression', 'The receiver confirms the payment', () => updateDoc(doc(A.db, 'settlements', 's1'), { status: 'confirmed' }));

  const passed = results.filter((r) => r.pass).length;
  console.log(`\n${passed}/${results.length} security-rule checks passed.`);
  if (process.env.RULES_RESULTS_JSON) {
    const { writeFileSync } = await import('node:fs');
    writeFileSync(process.env.RULES_RESULTS_JSON, JSON.stringify({ ranAt: new Date().toISOString(), passed, total: results.length, results }, null, 2));
  }
  await Promise.all(apps.map((a) => deleteApp(a)));
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((e) => {
  console.error('Rules test crashed:', e);
  process.exit(1);
});
