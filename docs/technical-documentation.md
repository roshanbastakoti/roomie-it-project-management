# Technical Documentation – Roomie 1.1.0 (IT Project Management version)

**Audience:** a developer who needs to install, configure, run, test or extend Roomie. **Last updated:** 2 December 2026.

Contents:
1. [Application overview](#1-application-overview)
2. [System requirements](#2-system-requirements)
3. [Installation](#3-installation)
4. [Development environment setup](#4-development-environment-setup)
5. [Firebase configuration](#5-firebase-configuration)
6. [Database architecture](#6-database-architecture)
7. [Application architecture](#7-application-architecture)
8. [Existing functionality](#8-existing-functionality)
9. [Household Bills functionality](#9-household-bills-functionality)
10. [User guide](#10-user-guide)
11. [Troubleshooting](#11-troubleshooting)
12. [FAQ](#12-frequently-asked-questions)
13. [Testing procedures and results](#13-testing-procedures-and-results)
14. [Release instructions](#14-software-release-instructions)
15. [Changelog](#15-changelog)

---

## 1. Application overview

Roomie is a cross-platform mobile app (iOS and Android) for students in share houses. It covers chores, shared purchases backed by receipt photos, balances and settling up and, from 1.1.0, household bills with per-person payment tracking.

| | |
|---|---|
| Framework | Expo SDK 58 (React Native 0.88, React 19), TypeScript 6 |
| Navigation | Expo Router 58 (file-based routes in `src/app/`; stack, bottom tabs, modals) |
| Backend | Firebase Authentication (email/password) and Cloud Firestore (live listeners) |
| Firebase project | `roomie-itpm-rgwgi` (Spark plan), Firestore in `australia-southeast1` |
| Runs in | Expo Go (no custom native code), iOS Simulator, Android emulator |
| Tests | Jest (`jest-expo`), Firebase Emulator Suite rules tests, live rules self-check |

## 2. System requirements

**Development machine**
- macOS, Windows or Linux. Developed on macOS (Apple silicon).
- Node.js LTS (developed with **v24.16**) and npm.
- Git.
- Optional, only for `npm run test:rules`: **Java JDK 21 or newer** (the Firebase emulator requires it).
- Optional: Xcode (iOS Simulator) or Android Studio (Android emulator).
- No global Firebase CLI is needed; scripts use `npx firebase-tools@latest`.

**Phone**
- **Expo Go** that supports SDK 58 (from the App Store or Google Play).
- iPhone, Expo Go 57+: Expo Go and the Expo CLI on the computer must be signed in to the **same Expo account** (`npx expo login`).
- The phone and computer on the same network, or use the tunnel (`npm start`).

**Accounts**
- A Google account with access to the Firebase project (to deploy rules and view data).
- An Expo account (free) for iPhone testing.

## 3. Installation

```bash
# 1. Get the code
git clone <repository-url> Roomie-IT-Project-Management   # or copy the folder
cd Roomie-IT-Project-Management

# 2. Install dependencies (the flag avoids a known react-dom peer conflict from web-only packages)
npm ci --legacy-peer-deps          # exact versions from package-lock.json
# (npm install --legacy-peer-deps also works)

# 3. Configure Firebase (see §5)
cp .env.example .env               # then fill in the six EXPO_PUBLIC_FIREBASE_* values

# 4. Run
npx expo start                     # LAN: scan the QR code with the Camera (iOS) or Expo Go (Android)
npm start                          # same, through a tunnel (for restrictive Wi-Fi)
```

To add a package later, always use `npx expo install <package> -- --legacy-peer-deps`. It picks the version that matches SDK 58.

## 4. Development environment setup

| Step | Command / action |
|---|---|
| Editor | VS Code, with the ESLint extension recommended |
| Type checking | `npm run typecheck` |
| Linting | `npm run lint` |
| Unit tests | `npm test` |
| Clear Metro cache after changing `.env` | `npx expo start --clear` |
| Sign in to Expo (iPhone) | `npx expo login` |
| Sign in to Firebase CLI (deploys, seeding not required) | `npx firebase-tools@latest login` |

**Project rules for contributors** (from `AGENTS.md`):
- Routes live only in `src/app/`. Components, hooks and logic go elsewhere.
- Don't create or edit `ios/` or `android/` by hand; configure native behaviour in `app.json`.
- Expo APIs change every SDK. Check the docs for SDK 58 (`https://docs.expo.dev/versions/v58.0.0/`) rather than relying on memory.
- Run lint and typecheck before calling a task done.

## 5. Firebase configuration

### 5.1 The two Firebase projects

| Project | Used by | Notes |
|---|---|---|
| `roomie-itpm-rgwgi` | **This repository** (IT PM, 1.1.0) | Set in `.firebaserc`, `.env` and the `deploy:firebase` script |
| `roomie-b59ac` | Mobile Development version only | Never deploy to it from this repository |

### 5.2 Web app config (`.env`)

Get these values in the Firebase console → Project settings → General → Your apps → *Roomie ITPM* (Web) → SDK setup and configuration. With the CLI, run `npx firebase-tools@latest apps:sdkconfig WEB --project roomie-itpm-rgwgi`.

```
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=roomie-itpm-rgwgi
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

- `EXPO_PUBLIC_` variables are bundled into the app. That's acceptable for a Firebase **web** config: it only identifies the project, and the security rules decide access.
- `.env` is listed in `.gitignore` and must not be committed.
- **Never** add a service-account key (`*-firebase-adminsdk-*.json`) to this project. Nothing here needs one, and the seed script signs in as the demo users instead.

### 5.3 Services used

| Service | Setting |
|---|---|
| Authentication | Email/Password provider. Enabled by the deploy (`firebase.json` → `auth.providers.emailPassword`) |
| Cloud Firestore | `(default)` database, Native mode, `australia-southeast1` |
| Security rules | `firestore.rules`, published with `npm run deploy:firebase` |
| Indexes | `firestore.indexes.json` (none needed; every query is a single `where('houseId', '==', …)`) |
| Storage / Functions | **Not used.** This keeps the project on the free Spark plan |

### 5.4 Setting up a brand-new Firebase project (if you fork Roomie)

```bash
npx firebase-tools@latest login
npx firebase-tools@latest projects:create <your-project-id>
npx firebase-tools@latest apps:create WEB "Roomie" --project <your-project-id>
# Enable the Cloud Firestore API in Google Cloud console if the next command says it is disabled, wait 2–5 min
npx firebase-tools@latest firestore:databases:create "(default)" --location australia-southeast1 --project <your-project-id>
# Put <your-project-id> in .firebaserc and in the deploy:firebase script, fill .env, then:
npm run deploy:firebase       # rules, indexes, enables Email/Password
npm run seed                  # demo house and live rules self-check
```

## 6. Database architecture

Cloud Firestore (NoSQL document database). Every document that belongs to a house stores `houseId`, so the app listens with one query per collection: `where('houseId', '==', currentHouse)`.

### 6.1 Collections

| Collection | Document ID | Fields | Written by |
|---|---|---|---|
| `users` | Auth UID | `name`, `email`, `photoUrl`, `payId`, `houseId`, (`joinCode`) | The user; admin may set `houseId` to null when removing someone |
| `houses` | auto / `demo-roshanhome` | `name`, `inviteCode`, `adminId`, `members[]` | Admin; members add or remove only themselves |
| `invites` | the 6-char code | `houseId` | Admin (looked up with `get` only, never listed) |
| `chores` | auto | `houseId`, `title`, `assignedTo`, `isDone`, `dueDate`, `repeat`, `rotation[]`, `lastDoneBy` | Admin; members tick off |
| `expenses` | auto | `houseId`, `title`, `amount`, `paidBy`, `splitBetween[]`, `createdAt`, `receiptThumb` | Payer |
| `receipts` | same ID as the expense | `houseId`, `paidBy`, `image` (JPEG data URI ≤ 900k chars), `width`, `height`, `bytes`, `uploadedAt` | Payer (same batch as the expense) |
| `settlements` | auto | `houseId`, `fromUser`, `toUser`, `amount`, `status` (`pending`/`confirmed`), `createdAt` | Sender creates; receiver confirms |
| **`bills`** (new) | auto | `houseId`, `title`, `description`, `category`, `amount`, `billDate`, `dueDate`, `paidBy`, `splitBetween[]`, `pendingShares[]`, `paidShares[]`, `createdBy`, `createdAt` | See §9.4 |

### 6.2 Relationships

```mermaid
erDiagram
    HOUSE ||--o{ USER : "members[] / users.houseId"
    HOUSE ||--|| INVITE : "inviteCode"
    HOUSE ||--o{ CHORE : houseId
    HOUSE ||--o{ EXPENSE : houseId
    EXPENSE ||--|| RECEIPT : "same id"
    HOUSE ||--o{ SETTLEMENT : houseId
    HOUSE ||--o{ BILL : houseId
    USER ||--o{ BILL : "paidBy / createdBy"
    USER }o--o{ BILL : "splitBetween, pendingShares, paidShares"
```

### 6.3 Bill document example

```json
{
  "houseId": "demo-roshanhome",
  "title": "Electricity (Sep–Nov)",
  "description": "AGL quarterly bill, paid online",
  "category": "electricity",
  "amount": 120,
  "billDate": "2026-11-29",
  "dueDate": "2026-12-07",
  "paidBy": "<roshan uid>",
  "splitBetween": ["<roshan uid>", "<mek uid>", "<zing uid>"],
  "pendingShares": [],
  "paidShares": [],
  "createdBy": "<roshan uid>",
  "createdAt": "2026-12-02T02:21:15.000Z"
}
```

Design decisions:
- **Share state lives on the bill** (two arrays) rather than in a sub-collection. One listener gives the whole picture, and updates are atomic with `arrayUnion`/`arrayRemove`.
- **Bills don't feed the purchase balances** (`money.ts`). Each bill is settled on its own, which prevents the same payment from counting twice.
- **Amounts are dollars (number) in Firestore, cents in code.** All maths converts to integer cents (`toCents`) first.

## 7. Application architecture

```mermaid
flowchart TB
    subgraph Phone["Expo app (React Native)"]
        Screens["Screens (src/app/*) – Expo Router"]
        Components["Components (src/components/*)"]
        Store["HouseProvider / useHouse() (src/store/house-store.tsx)"]
        Logic["Pure logic: money.ts · bills.ts · dates.ts"]
        Alerts["ActivityAlerts + notifications (local)"]
    end
    subgraph Firebase["Firebase project roomie-itpm-rgwgi"]
        Auth["Authentication"]
        FS["Cloud Firestore + security rules"]
    end
    Screens --> Components
    Screens --> Store
    Components --> Store
    Screens --> Logic
    Store --> Logic
    Store -- "onSnapshot listeners / batched writes" --> FS
    Store -- "sign in / sign up" --> Auth
    Alerts --> Store
```

| Layer | Files | Responsibility |
|---|---|---|
| Routes / screens | `src/app/_layout.tsx` (stack), `src/app/(tabs)/_layout.tsx` (tabs: Home, Chores, Expenses, **Bills**, House), screens and modal forms | UI and navigation |
| Components | `components/ui.tsx` (design system), `rows.tsx`, `balances.tsx`, `form-sheet.tsx`, `receipt-picker.tsx`, **`bills.tsx`** | Reusable UI |
| State and data | `store/house-store.tsx` | Auth state, live Firestore listeners, every write action, readable errors, offline queue handling |
| Domain logic | `store/money.ts`, **`store/bills.ts`**, `store/dates.ts`, `store/types.ts` | Calculations and validation, with no React or Firebase |
| Platform | `lib/firebase.ts`, `lib/receipt.ts`, `lib/notifications.ts`, `lib/app-info.ts` | Firebase init (AsyncStorage persistence), photo shrinking, local notifications, version label |
| Server rules | `firestore.rules` | Authorisation and validation (the real protection) |

Key patterns:
- **Live data:** one `onSnapshot` per collection for the current house. Changes appear on other phones in about a second.
- **Optimistic writes:** simple writes are applied locally first (`inBackground`), with an alert if the server rejects them. Saves that must succeed (purchases, bills) await `commitOrQueue`. It returns `'queued'` when offline instead of hanging.
- **Defence in depth:** the UI hides actions a user can't take, and the rules refuse them anyway.

## 8. Existing functionality

These features come from 1.0.0 and are unchanged.

| Area | Screens | Notes |
|---|---|---|
| Onboarding | `index.tsx` (splash), `login.tsx`, `signup.tsx`, `house-setup.tsx` | Session persisted; create a house (admin) or join with a code |
| Home | `(tabs)/home.tsx` | Net balance, receipt shortcut, your chores, recent purchases (+ bills card in 1.1) |
| Chores | `(tabs)/chores.tsx`, `chore-form.tsx` | Once / weekly / fortnightly, rotation, admin-only editing |
| Purchases | `(tabs)/expenses.tsx`, `expense-form.tsx`, `expense/[id].tsx` | Receipt photo required; equal split; payer edits |
| Settling up | `settle/[userId].tsx`, `components/balances.tsx` | PayID copy; receiver confirms |
| House | `(tabs)/house.tsx`, `payid-form.tsx` | Invite code, members, admin hand-over, remove, move out, log out |
| Notifications | `store/use-activity-alerts.ts`, `lib/notifications.ts` | Local banners and chore reminders |

## 9. Household Bills functionality

### 9.1 Screens

| Route | Purpose |
|---|---|
| `src/app/(tabs)/bills.tsx` | Summary (your unpaid shares, owed to you), payments to confirm, open bills, history. Loading, error and empty states |
| `src/app/bill/[id].tsx` | Bill detail: totals, dates, payer, progress, each person's status. "I've paid my share"; payer actions; "Add next month's bill" |
| `src/app/bill-form.tsx` | Add / edit / copy. Type, title, notes, amount, bill date, due date, payer, split, live share preview |

### 9.2 Share state machine

```mermaid
stateDiagram-v2
    [*] --> Owes: bill created (person in split, not payer)
    Owes --> Pending: person taps "I've paid my share"
    Pending --> Owes: person taps "I haven't paid yet" / payer taps "Not yet"
    Pending --> Paid: payer taps "Got it"
    Owes --> Paid: payer marks paid (e.g. cash)
    Paid --> Owes: payer taps "Undo" (mistake)
```

The payer's own share is never in either list; it counts as paid because they paid the whole bill.

### 9.3 Calculations (`src/store/bills.ts`)

- `billShareCents = floor(amountCents / splitBetween.length)`. The leftover cents are covered by the payer (`billLeftoverCents`).
- `stillOwing = splitBetween − paidBy − paidShares` (pending people still owe until confirmed).
- `outstandingCents = stillOwing.length × share`, and `collectedCents = total − outstanding`.
- `billTotalsFor(me, bills)` returns `oweCents` (my unpaid shares), `pendingCents` (shares I said I paid), `owedCents` (others still owe me), `myUnpaid` (sorted by due date) and `toConfirm`.
- Worked example: Roshan pays $120 electricity, split 3 ways. Share $40.00. Roshan is owed $80.00, and Mek and Zing owe $40.00 each. When Mek's payment is confirmed, Roshan is owed $40.00.

### 9.4 Who can do what (enforced in `firestore.rules`)

| Action | Allowed for | Extra conditions |
|---|---|---|
| Read / list bills | Members of the bill's house | — |
| Create | Any member | `createdBy` = you; payer and split are current members; share lists empty; all fields valid |
| Edit title, notes, type, dates | Creator or payer | Shares unchanged |
| Edit amount, payer, split | Creator or payer | Only while nobody is pending or paid |
| Mark own share pending / cancel it | Each person in the split (not the payer) | Only their own ID |
| Confirm / reject / mark paid / undo | Payer only | Lists stay a subset of the split, exclude the payer and don't overlap |
| Delete | Creator or payer | No confirmed payments |

Validation (client `validateBill` and server `validBill`):
- title 1–80 characters; notes 0–300 characters
- category in {rent, electricity, gas, water, internet, other}
- 0 < amount ≤ 100,000
- `YYYY-MM-DD` dates, with the due date on or after the bill date
- split of 1–20 people, all current housemates
- no unknown fields

### 9.5 Integration points

- `house-store.tsx`: `bills` listener, `billsError`, and the actions `addBill`, `updateBill`, `deleteBill`, `markSharePaid`, `cancelSharePaid`, `confirmShare`, `rejectShare` and `undoShare`.
- `(tabs)/home.tsx`: card for unpaid shares or payments to confirm.
- `(tabs)/house.tsx`: move-out and remove warnings include bill money; version footer.
- `use-activity-alerts.ts`: notifications for new bills, payments to confirm and confirmed shares. Reminders at 6 pm the day before and 8 am on the due date.

## 10. User guide

See **[user-guide.md](user-guide.md)** for step-by-step instructions for housemates.

## 11. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Red screen: "Firebase is not set up yet" | `.env` missing or empty | Create `.env` (§5.2), then `npx expo start --clear` |
| Changes to `.env` not picked up | Metro cache | `npx expo start --clear` |
| `npm install` fails with ERESOLVE / peer dependency | react-dom peer conflict | `npm install --legacy-peer-deps` |
| iPhone can't open the QR code / "project not found" | Expo Go 57+ account check | `npx expo login` on the computer; sign in to the same account in Expo Go |
| Phone can't reach the dev server | Uni / public Wi-Fi blocks LAN | Use a hotspot, or `npm start` (tunnel) |
| "You don't have permission to do that" | Rule refused the write (wrong user or invalid data) | Check who is logged in; only the payer confirms; amounts are locked after payments |
| Bills tab: "Couldn't load bills" | Rules not deployed to this project, or no network | `npm run deploy:firebase`; check the connection |
| `npm run seed` says permission denied | Rules not deployed yet | `npm run deploy:firebase`, then seed again |
| `npm run seed`: account "exists with a different password" | A demo email was registered with another password | Delete the user in Firebase console → Authentication, then seed again |
| `npm run test:rules`: "no longer supports Java version before 21" | Old JDK | Install JDK 21+ (`brew install --cask temurin@21`) |
| `npm test`: "React Native Jest preset … moved" | Missing peer package | `npx expo install @react-native/jest-preset -- --save-dev --legacy-peer-deps` |
| Can't delete a bill | A payment was confirmed | By design (keeps the history honest). The payer can undo the payments first |
| Can't change a bill's amount | Someone has paid or said they paid | By design. Ask them to cancel, or the payer can undo, then edit |
| No reminders | Notification permission denied, or Expo Go on web | Allow notifications in iOS Settings → Expo Go |

## 12. Frequently asked questions

**Does Roomie move money?** No. It records who paid whom. Payments happen through each person's bank (PayID).

**Why are bills separate from purchases?** Bills are paid back bill by bill (with a status for each person). Purchases use one running balance per housemate. Keeping them separate means a payment is never counted twice.

**Why does a purchase need a receipt but a bill doesn't?** Purchases are ad hoc, so the receipt proves them. Bills usually arrive by email, and their notes field can hold the account or reference.

**What happens to the leftover cent when $100 is split three ways?** Each person pays $33.33, and the payer covers the extra 1c.

**Can I record a bill someone else paid?** Yes. Choose them under "Who paid the bill?". Only they can confirm repayments.

**Is my data visible to other houses?** No. The security rules only let members of a house read its documents.

**Where is the data stored?** In Cloud Firestore in Sydney (`australia-southeast1`).

**Can this version break the Mobile Development app?** No. It has a different folder, Git repository, Firebase project, Expo slug and bundle ID.

## 13. Testing procedures and results

| Procedure | Command | Latest result (2 Dec 2026) |
|---|---|---|
| Unit tests | `npm test` | 28/28 pass |
| Typecheck | `npm run typecheck` | Pass |
| Lint | `npm run lint` | Pass |
| Live integration + rules self-check | `npm run seed` | Pass; 10/10 refusals |
| Emulator rules suite | `npm run test:rules` | Not run (needs Java 21) |
| Build check | `npx expo export --platform ios` | Pass |
| Manual / UAT | See testing-report §6–7 | Not run (student) |

Full details: **[testing-report.md](testing-report.md)**.

## 14. Software release instructions

1. **Finish the change** on a branch. Run `npm test`, `npm run typecheck` and `npm run lint` (and `npm run test:rules` if the rules changed).
2. **Bump the version** in three places: `app.json` → `expo.version`, `package.json` → `version`, and `src/lib/app-info.ts` → `APP_VERSION`. Use semantic versioning: a new feature bumps the minor version, a fix bumps the patch.
3. **Update `CHANGELOG.md`** with Added / Changed / Fixed / Known issues.
4. **Deploy rules** if `firestore.rules` changed: `npm run deploy:firebase` (targets `roomie-itpm-rgwgi` only). Then run `npm run seed` to re-verify live.
5. **Commit and tag:** `git commit -am "Release 1.x.y"` then `git tag v1.x.y`, and push the commits and tags (`git push && git push --tags`) once a remote exists.
6. **Distribute:**
   - *Class demo / markers:* `npx expo start` (or `npm start`), opened in Expo Go.
   - *Over-the-air update (optional, needs EAS):* `npx eas-cli@latest update --branch production --message "1.x.y"`.
   - *Store build (optional, needs Apple/Google developer accounts):* `npx eas-cli@latest build --platform ios|android`, then `npx eas-cli@latest submit`. An `eas.json` would need to be created first with `npx eas-cli@latest build:configure`.

## 15. Changelog

See **[../CHANGELOG.md](../CHANGELOG.md)**. Summary of 1.1.0 (2 Dec 2026): Household Bills feature, bills security rules, tests, a separate Firebase project and documentation.
