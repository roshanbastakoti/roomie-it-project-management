# E. Testing and Quality Assurance Report

**Project:** Roomie – IT Project Management · **Version tested:** 1.1.0 (the “Add Household Bills feature” commit and later) · **Tester:** Roshan Bastakoti (automated runs on 2 Dec 2026 carried out with an AI coding assistant) · **Date:** 2 December 2026

> Only tests that were **actually run** have a result. Tests not yet run are marked **NOT RUN** with the reason. Raw output is in [`docs/evidence/`](evidence/).

## 1. Summary

| Test level | What | Result | Evidence |
|---|---|---|---|
| Static checks | TypeScript (`tsc --noEmit`), ESLint (`expo lint`) | **PASS** (0 errors, 0 warnings) | §2 |
| Build | iOS JavaScript bundle (`expo export --platform ios`), every route compiles | **PASS** | §2 |
| Dependency health | `npx expo-doctor` | **1 check FAILED**: 7 Expo packages one patch release behind (accepted, R10) | §2 |
| Unit tests | Bill maths, statuses, validation, purchase balances, dates (Jest) | **PASS 28 / 28** | `evidence/unit-test-output.txt` |
| Live Firebase integration | Seed script on `roomie-itpm-rgwgi`: accounts, house, chores, purchases + receipts, settlement, 4 bills with share changes, all through the deployed rules; run twice (create, then reset) | **PASS** | §4 |
| Live security checks | 10 forbidden actions against the deployed rules | **PASS 10 / 10 refused** | `evidence/live-firebase-check.json` |
| Emulator security suite | 52 checks (44 bills + 8 regression) in `scripts/test-rules.mjs` | **NOT RUN**: the Firebase emulator needs Java 21; this Mac has Java 17 | §5 |
| Original project untouched | SHA-256 of 63 files and `git status`, before and after | **PASS**: identical | `evidence/original-project-fingerprint.txt` |
| Manual / device testing of Bills | On iPhone with Expo Go | **NOT RUN**: needs the student's phone | §6 |
| User acceptance testing | Scripted scenarios with demo accounts | **NOT RUN**: to be done by the student | §7 |

## 2. Static checks and build

| ID | Check | Command | Result |
|---|---|---|---|
| ST-01 | Type safety | `npm run typecheck` | PASS |
| ST-02 | Lint rules (incl. React hooks rules) | `npm run lint` | PASS |
| ST-03 | Clean install from lockfile in the new folder | `npm ci --legacy-peer-deps` | PASS (21 npm audit advisories in dependencies, same as the original; not addressed) |
| ST-04 | Production JS bundle for iOS | `npx expo export --platform ios` | PASS: one 4.6 MB Hermes bundle |
| ST-05 | Expo project health | `npx expo-doctor` | 1 check failed: 7 packages out of date (patch versions). Same as the original. Not upgraded before submission (see risk R10) |

## 3. Unit tests (Jest, `npm test`)

File: `__tests__/bills-test.ts` (22 tests) and `__tests__/money-test.ts` (6 tests). Run on 2 Dec 2026: **28 passed, 0 failed**.

| ID | Area | What is checked | Result |
|---|---|---|---|
| UT-01 | Expense calculation | $120 split 3 ways = $40.00 each, 0c leftover | PASS |
| UT-02 | Share status | Payer = "payer"; others "owes"; outsider "none" | PASS |
| UT-03 | Balances | Payer owed $80 (own $40 share counted as paid); B and C owe $40 each | PASS |
| UT-04 | No double counting | "Says they paid" moves the share out of "owe" into "pending"; the payer is still owed until confirmed | PASS |
| UT-05 | Confirmation | After the payer confirms B: owed $40; $80 collected | PASS |
| UT-06 | Settled | Everyone paid: settled, $0 outstanding, $120 collected | PASS |
| UT-07 | Rounding | $100 / 3 = $33.33 each + 1c leftover covered by the payer; totals = $100.00 | PASS |
| UT-08 | Rounding | $89.99 / 3 = $29.99 + 2c | PASS |
| UT-09 | Payer not in split | Everyone in the split owes; the payer is owed the full amount | PASS |
| UT-10 | Multiple bills | Totals add up across bills; other people's bills ignored | PASS |
| UT-11 | Overdue | Overdue only if unpaid and past the due date | PASS |
| UT-12 | Integrity | Money fields lock after any payment | PASS |
| UT-13 | History | Sorted newest bill date first | PASS |
| UT-14 | Input validation | Accepts `120`, `120.5`, `$1,200.00`, ` 89.99 ` | PASS |
| UT-15 | Input validation | Rejects empty, 0, negative, text, 3 decimals, `1.2.3`, `12,5` | PASS |
| UT-16–22 | Input validation | Title required ≤ 80; amount ≤ $100,000; real dates; due ≥ bill date; payer and split must be housemates; notes ≤ 300 | PASS |
| RT-01–04 | Regression (existing feature) | Purchase splits, payer balances, pending vs confirmed settlements, netting | PASS |
| DT-01–02 | Dates | `addMonths` clamps 31 Jan → 28 Feb; `isValidISODate` rejects 2026-02-29 | PASS |

## 4. Firebase connectivity, authentication and database operations (live)

Run on 2 Dec 2026 against the **IT PM Firebase project `roomie-itpm-rgwgi`** with `npm run seed`. The seed script uses the same Firebase client SDK as the app, so every write goes through the deployed security rules.

| ID | Operation | Expected | Result |
|---|---|---|---|
| FB-01 | Connect to Firebase with the `.env` web config | Connected | PASS |
| FB-02 | Create 3 accounts (Email/Password) | Created | PASS (`created account …` ×3) |
| FB-03 | Log in to existing accounts on the second run | Logged in | PASS |
| FB-04 | Create house + invite code + profile in one batch | Allowed | PASS |
| FB-05 | Join house with invite code (Mek, Zing) | Allowed | PASS |
| FB-06 | Admin creates 6 chores | Allowed | PASS |
| FB-07 | Create 4 purchases, each with its receipt document in the same batch | Allowed | PASS |
| FB-08 | Housemate records a pending payment (settlement) | Allowed | PASS |
| FB-09 | Create 4 bills (by Roshan, Zing and Mek) | Allowed | PASS |
| FB-10 | Housemate marks own share pending; payer confirms; payer sets the paid list | Allowed | PASS |
| FB-11 | Reset on second run: query each collection by house, clear share lists, delete bills, purchases, receipts and settlements | Allowed | PASS |

### Live security checks (forbidden actions; expected: refused)

| ID | Attempt | Result |
|---|---|---|
| LS-01 | Mek confirms their own electricity share | PASS (denied) |
| LS-02 | Mek marks Zing's share as paid | PASS (denied) |
| LS-03 | Mek (not creator or payer) edits the rent amount | PASS (denied) |
| LS-04 | Roshan changes the rent amount after a payment | PASS (denied) |
| LS-05 | Roshan deletes the rent bill after a confirmed payment | PASS (denied) |
| LS-06 | Zing adds a bill with a negative amount | PASS (denied) |
| LS-07 | Zing adds a bill due before its bill date | PASS (denied) |
| LS-08 | Zing splits a bill with someone outside the house | PASS (denied) |
| LS-09 | Zing adds a bill with an unknown category | PASS (denied) |
| LS-10 | Roshan adds themselves to the paid list of their own bill (double counting) | PASS (denied) |

## 5. Security testing: emulator suite (written, NOT RUN)

`scripts/test-rules.mjs` contains **52 checks**:
- B01–B19: create and validation (zero, negative, text or over-limit amounts; empty or long titles; long notes; bad dates; unknown category; empty split; missing or extra fields; outsiders; fake creator; pre-paid shares)
- B20–B23: read access, including outsider get and list
- B24–B31: share status rules
- B32–B44: editing, locking and deleting
- R01–R08: regression checks on the original rules

It only runs against an offline `demo-` emulator project and refuses to run against a live one.

**Status: NOT RUN.** `firebase-tools` now requires **Java 21 or newer**, and the only JDK installed is Java 17. Running a downloaded portable JDK was not permitted in the automated session. To run it:

```bash
brew install --cask temurin@21          # or install any JDK 21+ from adoptium.net
npm run test:rules                       # prints PASS/FAIL per check; exit code 1 if any fail
```

Record the result here: `[TO COMPLETE: date, passed / 52]`

*For context, the Mobile Development project notes record that its original rules passed 21 emulator checks on 25 Nov 2026. That run isn't repeated here.*

## 6. Manual functional test cases: Bills feature on a device

**Status: NOT RUN** (needs the student's phone). Steps assume `npm run seed` was run first.

| ID | Steps | Expected result | Actual | Pass? |
|---|---|---|---|---|
| MT-01 | Log in as roshan@gmail.com → Bills tab | Summary: unpaid $29.66, owed $880.00; "Confirm payments" shows Zing's rent share; open bills: Electricity, Rent, Internet (overdue); History: Water | | |
| MT-02 | Tap **+** → save with every field empty | Errors under title and amount; nothing saved | | |
| MT-03 | Enter amount `-5`, then `12.345` | "Enter an amount like 120 or 120.50" | | |
| MT-04 | Move the due date before the bill date | "The due date can't be before the bill date" | | |
| MT-05 | Add "Gas (Nov)", $63, everyone | Preview "$21.00 each"; the bill appears in Open bills; Mek's phone shows it within seconds | | |
| MT-06 | Open Electricity as Mek → "I've paid my $40.00 share" | Status "Waiting for Roshan to confirm"; Roshan gets a notification or a confirm card | | |
| MT-07 | As Roshan → "Got it" | Mek shows "paid"; owed drops by $40.00; progress bar moves | | |
| MT-08 | As Roshan → open Rent → Edit | Amount, payer and split locked; title, notes and dates editable | | |
| MT-09 | As Roshan → delete Rent | No delete button (confirmed payment exists) | | |
| MT-10 | As Zing → open Electricity | No Edit button; can only mark her own share | | |
| MT-11 | Turn on airplane mode → open the Bills tab | Cached bills shown; saving says it's queued and syncs when back online | | |
| MT-12 | Electricity → "Add next month's bill" | Form pre-filled; dates moved one month | | |
| MT-13 | Regression: add a purchase with a receipt; tick a chore; settle up | Same behaviour as 1.0.0 | | |
| MT-14 | House tab | Footer "Roomie v1.1.0 · IT Project Management edition" | | |

## 7. User acceptance testing (UAT)

**Status: NOT RUN.** Acceptance criteria are taken from FR-B1–B13. Suggested participants: the student plus any housemates or classmates willing to try it `[TO COMPLETE]`. Don't record feedback that wasn't actually given.

| ID | User story | Acceptance criteria | Participant | Result / comments |
|---|---|---|---|---|
| UAT-01 | As the housemate who paid the electricity bill, I want to add it and split it so everyone knows their share | Bill added in under 1 minute; each share shown correctly | | |
| UAT-02 | As a housemate, I want to see which bills I still owe and by when | Unpaid shares and due dates visible on the Bills tab and Home | | |
| UAT-03 | As a housemate, I want to tell the payer I've paid | One tap; status changes on both phones | | |
| UAT-04 | As the payer, I want to confirm payments only when the money arrives | Confirm/Not yet; nobody else can confirm | | |
| UAT-05 | As a housemate, I want a history of past bills | Settled bills listed under History | | |
| UAT-06 | Overall: "Would you use this in your share house?" | Qualitative | | |

## 8. Project separation tests

| ID | Check | Result |
|---|---|---|
| SEP-01 | Original folder files unchanged (SHA-256 of 63 files, before vs after) | PASS |
| SEP-02 | Original `git status` and HEAD unchanged | PASS |
| SEP-03 | Original `.firebaserc` and `.env` still point to `roomie-b59ac` | PASS |
| SEP-04 | New project has its own Git repo with no remote (at test time, 2 Dec; it was later published to its own GitHub repository, never the Mobile Development one) | PASS |
| SEP-05 | New project's `.firebaserc`, `.env` and deploy script point only to `roomie-itpm-rgwgi`; all deploys logged `Deploying to 'roomie-itpm-rgwgi'` | PASS |
| SEP-06 | New project installs and builds independently (`npm ci`, `tsc`, bundle export) | PASS |
| SEP-07 | Different Expo slug and bundle IDs (`roomie-itpm`, `com.roshanbastakoti.roomie.itpm`) | PASS |

## 9. Defects found during testing

| ID | Found | Description | Severity | Fix | Status |
|---|---|---|---|---|---|
| D-01 | 2 Dec | `jest-expo` 58 failed to start: missing peer `@react-native/jest-preset` | Low (tooling) | Installed `@react-native/jest-preset` | Fixed |
| D-02 | 2 Dec | `firestore:databases:create` refused: Firestore API not enabled on the new project | Medium (setup) | Enabled the API; retried after propagation | Fixed |
| D-03 | 2 Dec | Firebase emulator refuses Java 17 | Medium (testing) | Workaround: live self-check; install JDK 21 to run the suite | Open |
| D-04 | Design review | Payer who moves out leaves unconfirmable shares | Low | Documented limitation (R13) | Accepted |

## 10. Quality assurance practices

- Pure logic (`bills.ts`, `money.ts`, `dates.ts`) is separated from UI and Firebase so it can be unit tested.
- The client checks every field in `validateBill`, and the server checks the same fields in `validBill`. A modified app can't bypass validation.
- Atomic Firestore updates (`arrayUnion`/`arrayRemove`) avoid lost updates when two housemates tap at once.
- The seed script doubles as a repeatable integration test of the deployed rules.
- Definition of Done: typecheck, lint and unit tests pass; feature works on a phone; docs and changelog updated; committed.
