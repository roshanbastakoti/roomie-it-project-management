# GitHub Repository Guide

**Repository link:** `[TO ADD: https://github.com/<your-username>/<repo-name> once created]`

> The repository has **not** been created or uploaded yet. Nothing has been pushed. Create it only when you're ready, using the steps below.

## 1. Current state

- The project folder is already a Git repository (branch `main`). It has its own history, starting with `b1ea5a4 Baseline: copy of Roomie (Mobile Development)`.
- It has **no remote**, so it can't push to the Mobile Development repository (`github.com/roshanbastakoti/roomie`) by accident.
- `.gitignore` excludes `node_modules/`, `.env`, `.expo/`, Firebase debug logs, service-account files and `.vscode/`.

## 2. Create the repository

**Option A – GitHub website**
1. Go to github.com → **New repository**.
2. Name it, e.g. `roomie-it-project-management`. Choose Public or Private (check what your lecturer needs access to).
3. **Don't** add a README, .gitignore or licence (the project already has them).
4. Then, in the project folder:
   ```bash
   git remote add origin https://github.com/<your-username>/roomie-it-project-management.git
   git push -u origin main
   ```

**Option B – GitHub CLI**
```bash
gh repo create roomie-it-project-management --private --source . --remote origin --push
```

**Before pushing, check that no secrets are staged:**
```bash
git ls-files | grep -E "\.env$|adminsdk|serviceAccount" || echo "OK – no secrets tracked"
```

If the lecturer needs access to a private repository: Settings → Collaborators → add their GitHub username `[TO COMPLETE]`.

## 3. Recommended repository structure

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

Optional: add a GitHub Release `v1.1.0` (Releases → Draft new release → tag `v1.1.0`) and attach the presentation `.pptx`.

## 4. Accessing project files

| Looking for… | Go to |
|---|---|
| How to run the app | `README.md` → Quick start, or `docs/technical-documentation.md` §3 |
| Project plan, risks, stakeholders, testing, closure | `docs/` (index in `docs/README.md`) |
| Presentation | `presentation/final-presentation.pptx` and `presentation/speaker-notes.md` |
| Test evidence | `docs/evidence/` |
| The new feature's code | `src/app/(tabs)/bills.tsx`, `src/app/bill/[id].tsx`, `src/app/bill-form.tsx`, `src/store/bills.ts`, `src/components/bills.tsx`, `firestore.rules` (bills section) |

## 5. Running the application from GitHub

```bash
git clone https://github.com/<your-username>/roomie-it-project-management.git
cd roomie-it-project-management
npm ci --legacy-peer-deps
cp .env.example .env          # fill in the Firebase web config (ask the owner, or use your own project – see technical docs §5)
npx expo start
```

A marker who doesn't have the `.env` values can still read the code, run `npm test`, and run `npm run test:rules` (offline emulator, no Firebase account needed).
