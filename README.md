# Roomie

**Shared living, simplified.** Roomie is a mobile app for students in share houses. It lets housemates take turns on chores, split shared purchases and keep track of who owes whom.

ITC502 Mobile Development, Project 2: React Native implementation of the Figma prototype from Project 1.

## Tech stack

| | |
|---|---|
| Framework | Expo SDK 58, React Native 0.88 |
| Language | TypeScript |
| Navigation | Expo Router (built on React Navigation: Stack, Bottom Tabs, modals) |
| Backend | Firebase Authentication + Cloud Firestore (live data shared between phones) |

### Dependencies used
- `expo-router`, `react-native-screens`, `react-native-safe-area-context`: navigation
- `@expo-google-fonts/inter`, `expo-font`: the Inter font from the Figma design
- `@expo/vector-icons`: tab and UI icons
- `firebase`: Firebase JS SDK (Auth and Firestore; works in Expo Go)
- `@react-native-async-storage/async-storage`: keeps you logged in between launches
- `expo-image-manipulator`: shrinks receipt photos before they're saved
- `expo-image-picker`: receipt photos (camera or photo library)
- `expo-clipboard`: copy a housemate's PayID
- `expo-splash-screen`, `expo-status-bar`, `expo-linking`, `expo-constants`

## Firebase setup

The app is connected to the Firebase project **roomie-b59ac** (Spark plan, free). The web app config is in `.env` (not committed; `.env.example` lists the keys).

- **Authentication:** Email/Password enabled.
- **Firestore:** default database, rules from `firestore.rules`.
- After editing `firestore.rules`, publish with `npm run deploy:firebase` (asks you to log in to the Firebase CLI the first time).
- `npm run seed` creates or resets the demo house (see below). It signs in as the demo accounts, so it needs no extra keys.

Receipt photos are stored in Firestore as JPEG data URIs, so the project stays on the free Spark plan (Firebase Storage needs the paid Blaze plan). Each purchase is written as two documents in one batch:

- `expenses/{id}`: what was bought, the amount, who paid, `splitBetween` (who shares the cost) and a ~160px `receiptThumb` for the list.
- `receipts/{id}` (same id): the full photo (longest side up to 1600px, shrunk until it's under 700,000 characters; the rules cap it at 900,000, inside Firestore's 1 MiB document limit). It's only downloaded when someone opens the purchase.

The rules refuse a new purchase without its receipt, and only the payer can change or delete either document.

## How to run

You need a current LTS version of Node.js, and the **Expo Go** app on your phone (or an iOS Simulator or Android emulator).

```bash
npm install
npx expo start
```

Scan the QR code with the iPhone Camera (or with Expo Go on Android). Your phone and computer must be on the same network. If they can't connect (for example on university Wi-Fi), use `npm start`, which goes through a tunnel.

On a physical iPhone, Expo Go (57 and later) only opens the project when Expo Go and the Expo CLI on the computer are signed in to the same Expo account. Run `npx expo login` on the computer, and on every iPhone that will open the app, tap the account icon in Expo Go and sign in to that same account. Android phones don't need this (yet). The Expo account only serves the app; inside Roomie, each person still logs in with their own Roomie account.

If `npm install` reports a peer-dependency conflict, run `npm install --legacy-peer-deps`.

### Demo accounts
`npm run seed` creates a sample house called "RoshanHome" (invite code `RSH482`).

| Email | Password | Role |
|---|---|---|
| roshan@gmail.com | 123456 | Admin |
| mek@gmail.com | 123456 | Housemate |
| zing@gmail.com | 123456 | Housemate |

To restore the sample data, run `npm run seed` again. It also moves anyone who joined the demo house back to "no house".

## Project structure

```
assets/            app icon and splash image
src/
  app/             screens: each file is a route (Expo Router)
    index.tsx        Splash
    login.tsx        Login
    signup.tsx       Sign up
    house-setup.tsx  Create or join a house
    (tabs)/          Home · Chores · Expenses · House
    expense/[id].tsx Purchase detail
    settle/[userId].tsx  Settle up
    chore-form.tsx, expense-form.tsx, payid-form.tsx   modal forms
  components/      reusable UI (Button, Card, Field, Avatar, rows, receipt picker, form sheet)
  lib/             Firebase connection and receipt photo helper
  store/           data model, app state (Firestore), money and date helpers
firestore.rules    who can read and write what
scripts/           seed-demo.mjs (demo house)
  theme.ts         colours, fonts and spacing from the Figma file
```

## Current status (Project 2 milestone)

**Done**
- Splash and Login screens, plus Sign up, with stack navigation
- Create a house or join one with a 6-character invite code
- Four bottom tabs: Home, Chores, Expenses, House
- Chores that repeat once, weekly or fortnightly and pass to the next person when ticked
- Purchases with a receipt photo, split equally between the housemates you choose
- **Clickable purchase cards** that open a detail screen
- A running balance with each housemate, plus Settle up with a PayID copy button and payment confirmation
- Admin tools: make someone admin, remove a housemate, generate a new invite code
- UI matches the Figma design (colours, Inter font, spacing) using shared components

**Next (final project)**
- Firebase Auth and Firestore, so housemates share live data across phones
- Receipt photos stored in Firestore (full photo plus a list thumbnail)
- Chore-day reminders with `expo-notifications`
