# F. Project Closure Report

**Project:** Roomie – IT Project Management · **Version delivered:** 1.1.0 · **Prepared by:** Roshan Bastakoti · **Date:** 2 December 2026

> Items still open at the time of writing are listed in §4. This report should be finalised `[TO COMPLETE]` after the Assessment 2 presentation and the on-device UAT.

## 1. Final deliverables

| Deliverable | Status | Location / evidence |
|---|---|---|
| Independent IT PM project (folder, Git repo, Firebase project) | Delivered | `Project Management/Roomie-IT-Project-Management/`; Firebase `roomie-itpm-rgwgi` |
| Roomie 1.1.0 with all 1.0.0 features | Delivered | `src/`; regression unit tests RT-01–04 |
| Household Bills feature (FR-B1–B13) | Delivered | `src/app/(tabs)/bills.tsx`, `bill/[id].tsx`, `bill-form.tsx`, `store/bills.ts` |
| Security rules for bills | Delivered and deployed | `firestore.rules`; live check 10/10 |
| Automated tests | Delivered | 28 unit tests pass; 52-check emulator suite written (not run) |
| Project documentation A–F | Delivered | `docs/` |
| Technical documentation and user guide | Delivered | `docs/technical-documentation.md`, `docs/user-guide.md` |
| Assessment 2 presentation and speaker notes | Delivered (screenshots to add) | `presentation/` |
| Professional reflection | Draft (personal sections to complete) | `docs/professional-reflection.md` |
| GitHub repository | Not yet created | `docs/github-guide.md` |

## 2. Project outcomes

- Roomie now covers all three sources of share-house friction: chores, purchases and **bills**.
- Bills fixes the gaps found in 1.0.0: no receipt is needed, there are due dates, the payer can be anyone, and each person's status is shown for each bill.
- Calculations are exact to the cent and can't double count. This is shown by unit tests, including the brief's $120 ÷ 3 example.
- Household data stays private to the house, and the deployed rules refuse invalid or unauthorised changes.
- The submitted Mobile Development project was verified unchanged (63 files, Git state, Firebase target).

## 3. Achievement of objectives

| Objective | Result | Evidence |
|---|---|---|
| O1 Independent copy, original untouched | **Achieved** | testing-report §8 |
| O2 Household Bills delivered | **Achieved** (device UAT pending) | FR-B table; testing-report §3–4 |
| O3 Exact calculations | **Achieved** | 28/28 unit tests |
| O4 Data privacy | **Largely achieved** (live checks pass; full emulator suite not yet run) | testing-report §4–5 |
| O5 Assessment deliverables | **Achieved**, except personal inputs | `docs/`, `presentation/` |

## 4. Outstanding issues

| # | Issue | Owner | Action |
|---|---|---|---|
| 1 | Emulator rules suite (52 checks) not run: needs Java 21 | Roshan | Install JDK 21, run `npm run test:rules`, record the result in testing-report §5 |
| 2 | On-device testing and UAT of Bills not done | Roshan | Run MT-01–14 and UAT-01–06 on the iPhone; record the results |
| 3 | No app screenshots of the Bills screens | Roshan | Capture them on the phone; add them to slides 6–7 |
| 4 | Peer feedback responses and reflection personal sections | Roshan | Complete the `[TO COMPLETE]` placeholders |
| 5 | GitHub repository not created | Roshan | Follow `docs/github-guide.md` |
| 6 | 7 Expo packages one patch release behind | — | Accepted; upgrade after submission with `npx expo install --fix` |
| 7 | A payer who moves out leaves unconfirmable shares | — | Future: let the admin reassign or close the bill |
| 8 | 21 npm audit advisories in dependencies (same as 1.0.0) | — | Review after submission; most are in development tooling |

## 5. Lessons learned

These are the project-level lessons supported by evidence. Personal reflections belong in `professional-reflection.md`.

1. **Inspect before you build.** The proposed "shared expense" feature already existed in 1.0.0. Inspecting the code first changed the increment to *Household Bills*, which avoided duplicated work.
2. **Isolate environments early.** Changing `.firebaserc` *before* running any Firebase command, and pinning the deploy script to one project, removed the biggest integration risk (R7/R9).
3. **Put rules and logic where they can be tested.** Pure modules (`bills.ts`) and a rules self-check in the seed script found tooling problems fast and give repeatable evidence.
4. **Tooling changes are a real schedule risk.** jest-expo's new peer package, Firestore API enablement and the emulator's Java 21 requirement each cost time. Leaving a buffer in Week 12 mattered.
5. **Agile scope control works.** Payment gateways, unequal splits and debt simplification were consciously left out, which kept the increment deliverable on time.

## 6. Future recommendations

| Priority | Recommendation | Benefit |
|---|---|---|
| High | Run the emulator suite in CI (GitHub Actions with Java 21) on every push | Automatic security regression testing |
| High | UAT with real share-house students | Validates usability and value |
| Medium | Unequal and percentage splits (e.g. bigger room pays more rent) | Real-world rent arrangements |
| Medium | Recurring bills that create themselves monthly | Less manual entry |
| Medium | Let the admin reassign or close bills of a payer who moved out | Fixes known limitation R13 |
| Medium | Debt simplification across three or more people | Fewer transfers |
| Low | Remote push notifications (development build + Apple Developer account) | Reminders even when the app has been closed for a long time |
| Low | Attach a PDF/photo of the bill (optional) | Proof for disputes |
| Low | Export a house statement (CSV/PDF) at move-out | Clean exit |

## 7. Sign-off

| Role | Name | Date | Signature |
|---|---|---|---|
| Project manager / developer | Roshan Bastakoti | `[TO COMPLETE]` | |
| Assessor acknowledgement (if required) | `[TO COMPLETE]` | | |
