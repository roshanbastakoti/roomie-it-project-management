# GitHub Repository Guide

**Repository:** https://github.com/roshanbastakoti/roomie-it-project-management (public, branch `main`)

## 1. What the repository contains

- The complete source code of Roomie 1.1.0, including the Household Bills feature, with its full Git history. The first commit, `Baseline: copy of Roomie (Mobile Development)`, is the starting point copied from the Mobile Development app on 2 December 2026. Every change after it belongs to this IT Project Management increment.
- All project documentation in `docs/`, and the Assessment 2 presentation in `presentation/`.
- Test code (`__tests__/`, `scripts/test-rules.mjs`) and test evidence (`docs/evidence/`).

Nothing secret is stored in the repository:
- `.gitignore` excludes `node_modules/`, `.env`, `.expo/`, Firebase debug logs, service-account files and `.vscode/`.
- The Firebase web configuration lives only in a local `.env` file; `.env.example` lists the keys without values.

## 2. Repository structure

```
roomie-it-project-management/
├── README.md                ← overview, quick start, links
├── CHANGELOG.md
├── LICENSE
├── app.json, package.json, package-lock.json, tsconfig.json, eslint.config.js
├── firebase.json, .firebaserc, firestore.rules, firestore.indexes.json
├── .env.example             ← keys only, no values
├── assets/                  ← app icons and splash
├── src/                     ← application code
├── __tests__/               ← unit tests
├── scripts/                 ← seed and rules tests
├── docs/                    ← all documentation (start at docs/README.md)
│   └── evidence/            ← test output and verification logs
└── presentation/            ← Assessment 2 slides and speaker notes
```

## 3. Finding project files

| Looking for… | Go to |
|---|---|
| How to run the app | `README.md` → Quick start, or `docs/technical-documentation.md` §3 |
| Project plan, risks, stakeholders, testing, closure | `docs/` (index in `docs/README.md`) |
| Presentation | `presentation/final-presentation.pptx` and `presentation/speaker-notes.md` |
| Test evidence | `docs/evidence/` |
| The new feature's code | `src/app/(tabs)/bills.tsx`, `src/app/bill/[id].tsx`, `src/app/bill-form.tsx`, `src/store/bills.ts`, `src/components/bills.tsx`, `firestore.rules` (bills section) |
| History of the work | the repository's Commits page, or `git log` |

## 4. Running the application from GitHub

```bash
git clone https://github.com/roshanbastakoti/roomie-it-project-management.git
cd roomie-it-project-management
npm ci --legacy-peer-deps
cp .env.example .env          # fill in the Firebase web config (ask the owner, or use your own project – see technical docs §5)
npx expo start
```

A reader without the `.env` values can still read the code, run `npm test`, and run `npm run test:rules` (offline emulator, no Firebase account needed).
