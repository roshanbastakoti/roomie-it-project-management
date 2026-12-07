# C. Risk Management Plan

**Project:** Roomie – IT Project Management · **Version:** 1.1.0 · **Owner:** Roshan Bastakoti · **Last reviewed:** 2 December 2026

## 1. Approach

- **Identification.** The first register was made in Week 9 (11 Nov 2026) in the *Risk Management Response Form* (10 risks; evidence: `Project Management/Roomie_App_Risk_Management_Response_Form.docx`). This document carries that register forward. It adds the risks introduced by Firebase (Sprint 3) and by the IT PM increment (Sprint 4).
- **Assessment.** Likelihood (L) and Impact (I) are each scored 1–5. Score = L × I. **High** is 12 or more, **Medium** 6–11, **Low** 5 or less. These are the same scales as the Week 9 worksheet.
- **Response types.** Avoid, Mitigate, Transfer or Accept, plus a contingency for if the risk happens anyway.
- **Monitoring.** The register is reviewed at the end of each sprint and before each submission. A risk is marked **Closed** only when evidence exists (a test, a file or a config).
- **Owner.** Every risk is owned by Roshan (individual project).

## 2. Risk register

| ID | Risk | L | I | Score | Response (type and actions) | Contingency | Status (2 Dec) |
|---|---|---|---|---|---|---|---|
| R1 | **Firebase connectivity issues** (no signal, uni Wi-Fi, service outage) stop data loading or saving | 3 | 4 | 12 High | *Mitigate:* Firestore offline cache and write queue; `commitOrQueue` tells the user a save is queued; friendly network error messages; Bills tab error state | Demo on the iPhone hotspot; pre-recorded screen video `[TO COMPLETE]` | Open – monitored |
| R2 | **Database inconsistencies**: shares that don't add up, orphaned docs, a person both "pending" and "paid" | 3 | 5 | 15 High | *Mitigate:* rules enforce consistent share lists (subset of split, payer excluded, no overlap); atomic `arrayUnion`/`arrayRemove`; money fields locked after payment; delete blocked after confirmed payments | Seed script resets demo data; the payer can "undo" a confirmation | Mitigated (live check 10/10) |
| R3 | **Authentication problems**: wrong password handling, lost session, Auth not enabled in the new project | 2 | 5 | 10 Med | *Mitigate:* Email/Password enabled by deploy (`firebase.json`); sessions persisted with AsyncStorage; readable auth errors | Recreate demo accounts with `npm run seed` | Closed: deploy enabled the provider; seed created and logged in 3 accounts |
| R4 | **Incorrect expense / bill calculations** (rounding, double counting) | 3 | 5 | 15 High | *Avoid/Mitigate:* integer cents; payer absorbs leftover cents; one state per share; bills kept separate from purchase balances; 28 unit tests incl. the $120 / 3 example | Payer can correct or undo a share; bill notes field | Closed: unit tests 28/28 |
| R5 | **Security and privacy**: outsiders reading a house's bills, housemates changing others' shares, fake bills | 3 | 5 | 15 High | *Mitigate:* rules check membership on every read/write; own-share-only updates; payer-only confirmation; validation of every field; no secrets in the repo (`.env` ignored, no service accounts) | Rotate invite code; remove member; redeploy rules | Mitigated: live 10/10 refusals; **emulator suite (52 checks) pending Java 21** |
| R6 | **Development delays / deadline pressure** (two subjects due in Week 12) | 4 | 4 | 16 High | *Avoid:* one clearly bounded feature; no payment gateway, unequal splits or debt simplification; reuse existing components | Cut "could" items (FR-B12, B13) if late (not needed: delivered) | Mitigated |
| R7 | **Integration problems**: new feature breaks existing screens, or the copy accidentally uses the original Firebase project | 3 | 5 | 15 High | *Avoid:* `.firebaserc` changed before any CLI command; deploy script pins `--project roomie-itpm-rgwgi`; `.env` regenerated for the new project; app `slug`/bundle ID changed; typecheck, lint and iOS bundle export | Revert to the Git “Baseline” commit | Closed: original verified unchanged (fingerprints) |
| R8 | **Testing limitations**: one developer, one phone, no real users, emulator needs Java 21 | 4 | 3 | 12 High | *Mitigate/Accept:* automated unit tests; live rules self-check; demo accounts simulate three housemates; UAT script for the student to run | State limitations openly in the testing report | Open: UAT and emulator suite pending |
| R9 | Accidentally modifying the **submitted Mobile Development project** | 2 | 5 | 10 Med | *Avoid:* work only in the new folder; read-only inspection of the original; before/after SHA-256 fingerprints and `git status` | Restore from the original's Git history / zip backup | Closed: verified unchanged |
| R10 | Expo / dependency changes (SDK updates, peer conflicts) | 3 | 3 | 9 Med | *Mitigate:* `npx expo install`; `--legacy-peer-deps`; lockfile committed; `npm ci` proved a clean install | Pin to the current lockfile; skip upgrades before submission | Open: expo-doctor reports 7 patch updates (accepted) |
| R11 | Demo failure on the day (Expo Go account, network, phone) | 3 | 4 | 12 High | *Mitigate:* the same Expo account on CLI and phone; hotspot; tunnel script; seed the data the day before | Screenshots in slides; screen recording `[TO COMPLETE]` | Open |
| R12 | Firebase free-tier limits or cost (Storage needs the paid Blaze plan) | 2 | 3 | 6 Med | *Avoid:* no Firebase Storage or Functions; receipts in Firestore under 1 MiB | Reduce photo size | Closed |
| R13 | Payer moves out with unconfirmed shares on their bills | 2 | 2 | 4 Low | *Accept:* documented limitation; move-out warning includes bill balances | Settle outside the app before leaving | Accepted |
| R14 | Academic integrity: AI-assisted work not declared | 2 | 5 | 10 Med | *Mitigate:* declare AI use per SAE policy in the reflection and submission | — | Open `[TO COMPLETE]` |

Carried over from Week 9 and since closed: R-W1 package conflicts (now R10), R-W2 uni Wi-Fi (now R11), R-W3 data loss on reload (closed by Firebase + AsyncStorage), R-W4 money precision (now R4), R-W5 scope creep (now R6), R-W8 limited multi-user testing (now R8).

## 3. Risk heat map (2 Dec 2026, open and mitigated risks)

| Likelihood \ Impact | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| **5** | | | | | |
| **4** | | | R8 | R6 | |
| **3** | | | R10 | R1, R11 | R2, R4, R5, R7 |
| **2** | | R13 | R12 | | R3, R9, R14 |
| **1** | | | | | |

## 4. Contingency plans for the highest-impact risks

1. **Live demo can't connect (R1/R11).** Switch to the iPhone hotspot. If that fails, run `npm start` (tunnel). If that fails too, present the screenshots in the slides and a pre-recorded walkthrough. The talk doesn't depend on the demo.
2. **Wrong balances seen during the demo (R2/R4).** Run `npm run seed` to restore known data. Explain the worked example ($120 ÷ 3) from the slides.
3. **Security rule regression (R5).** Run `npm run seed` (the live self-check fails loudly). Fix the rules, then redeploy with `npm run deploy:firebase`.
4. **Original project accidentally touched (R9).** Compare against `docs/evidence/original-project-fingerprint.txt`. Restore from the original repository's Git history or the `RoomieApp.zip` backup.

## 5. Monitoring log

| Date | Event | Action |
|---|---|---|
| 11 Nov 2026 | Register v1 (10 risks), Week 9 worksheet | High risks given responses |
| 18–25 Nov 2026 | Firebase added; Storage would need Blaze (R12) | Receipts moved into Firestore |
| 2 Dec 2026 | Firestore API not enabled on the new project (R7) | Enabled the API; created the DB in Sydney after propagation |
| 2 Dec 2026 | Firebase emulator requires Java 21 (installed: 17) (R8) | Live rules self-check added as interim evidence; emulator suite left for the student |
| 2 Dec 2026 | iOS Simulator not usable from the automated session (R8/R11) | Screenshots to be captured on the student's phone |
