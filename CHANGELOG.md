# Changelog – Roomie (IT Project Management version)

All notable changes to this project are documented here. Versions follow [Semantic Versioning](https://semver.org/): a new feature that doesn't break existing behaviour increases the minor version.

## [1.1.0] – 2026-12-02

The first release of the IT Project Management version. It is based on Roomie 1.0.0 from the Mobile Development subject.

### Added
- **Household Bills** feature:
  - Bills tab (`src/app/(tabs)/bills.tsx`): what you owe, what you're owed, payments to confirm, open bills and history. It has loading, error and empty states.
  - Bill detail screen (`src/app/bill/[id].tsx`): each person's share and status, collection progress, "I've paid my share", and payer actions (confirm, not yet, mark paid, undo).
  - Add/edit bill form (`src/app/bill-form.tsx`): type, title, notes, amount, bill date, due date, payer and split, with a live preview of each share. It also includes "Add next month's bill".
  - Pure logic module `src/store/bills.ts` (shares in whole cents, statuses, totals, validation) and the UI components in `src/components/bills.tsx`.
  - New Firestore collection `bills`, with live sync in `src/store/house-store.tsx`.
  - Home screen card for unpaid bill shares and payments to confirm.
  - Notifications for new bills, payments to confirm and confirmed payments, plus local reminders at 6 pm the day before and 8 am on the due date.
  - The House tab's move-out and remove warnings now include money owed on bills.
- Firestore security rules for `bills`: housemates only; field validation; each person can only mark their own share; only the payer confirms; amount, payer and split are locked once anyone has paid; bills with confirmed payments can't be deleted.
- Testing:
  - Jest unit tests (`__tests__/`, 28 tests)
  - Emulator security-rules suite (`scripts/test-rules.mjs`, 52 checks)
  - Live rules self-check in `npm run seed` (10 checks)
  - New scripts `npm test`, `npm run test:rules` and `npm run typecheck`
- Date helpers `addMonths`, `formatLongDate` and `isValidISODate` (`src/store/dates.ts`).
- Version label on the House tab ("Roomie v1.1.0 · IT Project Management edition").
- Project-management and technical documentation (`docs/`), Assessment 2 presentation (`presentation/`).

### Changed
- Uses its own Firebase project `roomie-itpm-rgwgi`, with the Firestore database in `australia-southeast1` (Sydney). The Mobile Development version keeps `roomie-b59ac`.
- `app.json`: slug `roomie-itpm`, version `1.1.0`, iOS bundle ID / Android package `com.roshanbastakoti.roomie.itpm`, so the two versions can never be confused.
- `package.json`: name `roomie-it-project-management`, version `1.1.0`. `deploy:firebase` now always targets `roomie-itpm-rgwgi`.
- The seed script also creates demo bills and checks that the deployed rules refuse 10 forbidden actions.

### Not changed
- Chores, purchases, receipts, balances, settle up, admin tools and the visual design (colours, fonts, components) behave exactly as in 1.0.0.

### Known issues
- `npx expo-doctor` reports 7 Expo packages one patch release behind (same as 1.0.0). They weren't upgraded so close to submission.
- If the housemate who paid a bill moves out, the remaining shares on that bill can't be confirmed (nobody else may confirm them).

## [1.0.0] – 2026-11-25 (Mobile Development version)

The baseline copied into this repository on 2026-12-02. Summary from that project's notes:
- Expo SDK 58 / React Native app with Splash, Login, Sign up, House setup and the Home, Chores, Expenses and House tabs.
- Firebase Authentication and Cloud Firestore with live sync between phones (from 18 Nov 2026).
- Receipt photos stored in Firestore (thumbnail plus full photo), with security rules tested on the emulator (21 checks, 25 Nov 2026).
- Local notifications and chore reminders.
