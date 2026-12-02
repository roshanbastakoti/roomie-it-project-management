# Roomie – IT Project Management

**Shared living, simplified.** Roomie is a mobile app for students in share houses. Housemates take turns on chores, split shared purchases, keep track of who owes whom and, from version 1.1, manage household bills such as rent, electricity and internet.

This repository is the **IT Project Management** version of Roomie (version **1.1.0**). It began as a copy of the Roomie app built for the Mobile Development subject. It adds one new feature, **Household Bills**, and the project-management documentation for the subject's Assessments 2 and 3.

> The Mobile Development version is a separate project in a separate folder, with its own Git repository and its own Firebase project (`roomie-b59ac`). Nothing in this repository changes it. This version uses the Firebase project **`roomie-itpm-rgwgi`**.

| | |
|---|---|
| Student | Roshan Bastakoti |
| Subject | IT Project Management – Assessment 2 (final presentation) and Assessment 3 (project documentation and reflection) |
| App version | 1.1.0 (see [CHANGELOG.md](CHANGELOG.md)) |
| GitHub repository | `[TO ADD: repository URL once created – see docs/github-guide.md]` |

## What's in this repository

```
Roomie-IT-Project-Management/
├── src/                  the Expo / React Native app (TypeScript)
│   ├── app/              screens; every file is a route (Expo Router)
│   ├── components/       reusable UI (incl. components/bills.tsx – new in 1.1)
│   ├── lib/              Firebase connection, receipts, notifications, app version
│   └── store/            data model, Firestore store, money/bill/date logic
├── __tests__/            Jest unit tests (bills, money, dates)
├── scripts/              seed-demo.mjs (demo data + live rules check), test-rules.mjs (emulator rules tests)
├── docs/                 project-management and technical documentation (start at docs/README.md)
├── presentation/         Assessment 2 slides (.pptx) and speaker notes
├── assets/               app icon and splash images
├── firestore.rules       security rules (who can read/write what)
├── firebase.json, .firebaserc, firestore.indexes.json   Firebase CLI config (project roomie-itpm-rgwgi)
├── app.json              Expo app config (slug roomie-itpm, version 1.1.0)
├── CHANGELOG.md
└── README.md
```

## Features

**Existing features (from the Mobile Development version, kept unchanged)**
- Sign up and log in (Firebase Authentication, email and password). You stay logged in between launches.
- Create a house (you become its admin) or join one with a 6-character invite code.
- Chores that happen once, weekly or fortnightly, with a turn rotation. Reminders arrive the evening before and on the morning of the due day.
- Purchases with a receipt photo, split equally between the housemates you choose.
- A running balance with each housemate and Settle up (PayID copy button; the receiver confirms the payment arrived).
- Admin tools: make someone admin, remove a housemate, generate a new invite code.

**New in 1.1.0: Household Bills**
- Add a bill with a type (rent, electricity, gas, water, internet, other), title, notes, amount, bill date and "pay your share by" date.
- Choose who paid the provider (any housemate) and who shares the cost. It's split equally in whole cents, and the payer covers any leftover cents.
- See each person's share and status: **owes → says they paid → paid**. Only the payer confirms.
- See open bills, overdue bills, what you owe, what you're owed, and a history of paid-off bills.
- "Add next month's bill" copies a bill forward a month.
- Home screen card, notifications and due-date reminders for bills.
- Firestore security rules restrict access to housemates, validate every field, lock the amount and split once anyone has paid, and stop people changing someone else's share.

Bills are settled bill by bill, separately from purchase balances, so the same money is never counted twice. Roomie only records payments; it never moves money.

## Quick start

You need Node.js (LTS; developed with v24) and the **Expo Go** app (SDK 58) on a phone, or an iOS Simulator / Android emulator.

```bash
npm install --legacy-peer-deps     # the flag avoids a known web-only peer-dependency conflict
cp .env.example .env               # then fill in the Firebase web config (see docs/technical-documentation.md §5)
npx expo start                     # scan the QR code with Expo Go
```

Demo data: `npm run seed` creates the demo house **RoshanHome** (invite code `RSH482`) in the IT PM Firebase project:

| Email | Password | Role |
|---|---|---|
| roshan@gmail.com | 123456 | Admin |
| mek@gmail.com | 123456 | Housemate |
| zing@gmail.com | 123456 | Housemate |

These are demo accounts in a test project, not real people's accounts.

## Checks

```bash
npm test               # Jest unit tests (28 tests)
npm run typecheck      # TypeScript
npm run lint           # ESLint (expo lint)
npm run test:rules     # Firestore security-rules tests on the local emulator (needs Java 21+)
npm run seed           # resets demo data and runs a live rules self-check (10 checks)
```

Test results are in [docs/testing-report.md](docs/testing-report.md).

## Documentation

Start at **[docs/README.md](docs/README.md)**. It maps every assessment requirement to the file that covers it.

## Security

- `.env` holds the Firebase **web** config and is not committed. This config identifies the project but isn't a secret; access is controlled by `firestore.rules`.
- No service-account keys or admin credentials are used or stored anywhere in this project.

## Licence

MIT (see [LICENSE](LICENSE)).
