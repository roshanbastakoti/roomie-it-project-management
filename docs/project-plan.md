# B. Project Plan – Weeks 3 to 12

**Project:** Roomie – IT Project Management · **Version:** 1.1.0 · **Prepared by:** Roshan Bastakoti · **Last updated:** 2 December 2026

> **Honesty note.** Roomie was built by one student across two subjects. There was no formal written plan at the start; it is documented **retrospectively** here from dated evidence. Each row is labelled:
> - **A (Actual):** backed by a dated file, Git commit or test log.
> - **R (Retrospective plan):** the plan as reconstructed now; the work happened, but the exact dates aren't evidenced.
> - **P (Planned):** not done yet.
>
> **Week mapping (assumption):** the "Week 10 Lab Activity" files are dated Wed 18 Nov 2026, so Week 10 is taken as 16–22 Nov. Weeks are counted back from there with no mid-trimester break. `[TO COMPLETE: correct the dates if the trimester calendar differs]`

## 1. Methodology

**Agile (iterative and incremental), adapted for a one-person student project.**

Why Agile: in the Week 4 methodology activity (8 Oct 2026, evidence: `Flip_Time_Methodology_Match-Up_Roshan_1036624.pdf`), I concluded that a new mobile app suits Agile because "the startup needs to release an MVP quickly and then improve it based on real user feedback… short iterations (sprints) let the team release small increments". Roomie's requirements did change, which supports that choice:

| Change during the project | Evidence | Agile response |
|---|---|---|
| Flutter dropped for Expo / React Native | Handover notes; first Expo commit 10 Oct 2026 | Changed the technology after an early spike, before much code existed |
| Shopping list removed from scope (13 Oct) | Handover notes / memory | Backlog item removed to protect the core features |
| Local storage first, then Firebase | Git history (Nov 11), Firebase work from 18 Nov | MVP with local data, then a backend iteration |
| Receipts moved from Firebase Storage to Firestore (25 Nov) | Handover notes, `src/lib/receipt.ts` | Avoided the paid Blaze plan (a cost risk) without dropping the feature |
| Bills added as the new IT PM increment (2 Dec) | This repository, commit “Add Household Bills feature (v1.1.0)” | A new increment built on a working product |

How Agile was applied in practice (solo adaptation):

- **Product backlog:** ideas, features and fixes were tracked in `PROJECT-NOTES.md` ("Still to do", "Ideas listed but not built").
- **Iterations:** about 1–3-week increments. Each ended with something that worked: a prototype, a working local app, a Firebase-backed app, the Bills feature.
- **Review:** each increment was checked on a real iPhone (Expo Go), and against the subject brief and assessment dates.
- **Retrospective:** problems and fixes were written into the project notes and risk register (e.g. the uni Wi-Fi blocking Expo, so I used a hotspot).
- **Definition of Done:** the feature works on a phone; `tsc`, lint and tests pass; the README/notes are updated; the work is committed.
- **Not used:** daily stand-ups, a Scrum Master or story-point velocity. These need a team, and I worked alone.

## 2. Phases (sprints)

| Sprint | Weeks | Goal | Main deliverable | Status |
|---|---|---|---|---|
| S0 Initiation | 3–4 | Choose the idea, methodology and stack | Roomie concept; Agile; Expo project created | A (partly R) |
| S1 Design | 4–5 | Design the UX and agree the scope | Figma prototype, report, presentation (Mobile Dev Project 1) | A |
| S2 MVP build | 6–9 | Working app with local data | Screens, navigation, chores, purchases, settle up; GitHub | A (dates R) |
| S3 Backend | 10–11 | Shared live data, security, notifications | Firebase Auth + Firestore, rules, receipts, reminders | A |
| S4 IT PM increment | 12 | Separate project, Bills feature, documentation | Roomie 1.1.0, docs, presentation | A (UAT and submission P) |

## 3. Week-by-week plan, activities and evidence

| Week (assumed dates) | Activities and tasks | Milestone / deliverable | Evidence | Status |
|---|---|---|---|---|
| **3** (28 Sep – 4 Oct) | Generate and compare project ideas (VisaWage, SettleTrack, Roomie); pick Roomie; identify the problem and users | Project idea chosen | Handover notes list the dropped ideas (no dated file) | R |
| **4** (5 – 11 Oct) | Methodology selection (Agile); read the Mobile Dev Project 1 brief; technical spike: Flutter vs Expo; create Expo project | **M1: Methodology and tech stack decided (10 Oct)** | Methodology PDF 8 Oct; brief PDF 8 Oct; Git `533a438` 10 Oct; backup zip 11 Oct | A |
| **5** (12 – 18 Oct) | Agree MVP scope (no shopping list; receipts required; Splitwise-style balances; chore rotation); Figma design; report; presentation | **M2: Prototype and design approved for build (14 Oct)** | `ITC502-Project1-Submission/` files dated 13–14 Oct | A |
| **6 – 8** (19 Oct – 8 Nov) | Build the screens with Expo Router; shared UI components from Figma tokens; in-memory store, then AsyncStorage; chores and rotation; purchases with receipt photo; balances; settle up | Working MVP on iPhone | Code exists in commits dated 11 Nov (committed in one session, so the build dates aren't evidenced) | R |
| **9** (9 – 15 Nov) | Commit history pushed to GitHub with README; Mobile Dev Project 2 presentation; **IT PM risk worksheet** (10 risks, scores, responses) | **M3: MVP in version control (11 Nov)**; risk register v1 | Git commits 11 Nov; `Roomie_App_Risk_Management_Response_Form.docx` 11 Nov; Project 2 guidelines 11 Nov | A |
| **10** (16 – 22 Nov) | Firebase project `roomie-b59ac`; Auth + Firestore replace the local store; security rules; seed script; Week 10 lab (AppSheet app testing) | **M4: Live shared data between phones (18 Nov)** | `.env.example`/rules dated 18 Nov; Week 10 lab files 18 Nov | A |
| **11** (23 – 29 Nov) | Receipts moved into Firestore; rules emulator tests (21 checks); local notifications and reminders; phone testing with demo accounts | **M5: Mobile Dev app complete (25 Nov)** | `firestore.rules` and README dated 25 Nov; handover notes | A |
| **12** (30 Nov – 6 Dec) | Create an independent IT PM copy; separate Firebase project; design and build Household Bills; rules, unit and live tests; documentation; presentation | **M6: Roomie 1.1.0 released (2 Dec)** | Git commits “Baseline…” and “Add Household Bills feature”; `docs/evidence/` | A |
| **12** (cont.) | On-device UAT of Bills; screenshots into slides; complete reflection placeholders; rehearse; create GitHub repo; submit | **M7: Assessment 2 presented; M8: Assessment 3 submitted** | — | P |

### Gantt view

```mermaid
gantt
    title Roomie – Weeks 3 to 12 (assumed calendar)
    dateFormat  YYYY-MM-DD
    axisFormat  %d %b
    section S0 Initiation
    Idea and problem (R)          :done, s0a, 2026-09-28, 7d
    Methodology + stack spike     :done, s0b, 2026-10-05, 6d
    section S1 Design
    Scope + Figma prototype       :done, s1, 2026-10-10, 5d
    section S2 MVP build
    Screens, chores, purchases (R):done, s2, 2026-10-19, 21d
    GitHub + risk register        :done, s2b, 2026-11-09, 4d
    section S3 Backend
    Firebase Auth + Firestore     :done, s3a, 2026-11-16, 4d
    Receipts, rules tests, alerts :done, s3b, 2026-11-23, 4d
    section S4 IT PM increment
    Separate project + Bills      :done, s4a, 2026-12-02, 1d
    Docs + presentation           :done, s4b, 2026-12-02, 1d
    UAT, rehearse, submit         :active, s4c, 2026-12-03, 4d
```

## 4. Milestones

| ID | Milestone | Target | Actual | Evidence |
|---|---|---|---|---|
| M1 | Methodology and stack decided | Week 4 | 10 Oct | Methodology PDF; first commit |
| M2 | Prototype and design complete | Week 5 | 14 Oct | Project 1 submission folder |
| M3 | MVP in version control | Week 9 | 11 Nov | Git history |
| M4 | Live shared data (Firebase) | Week 10 | 18 Nov | Rules/config files |
| M5 | Mobile Dev app complete | Week 11 | 25 Nov | README, notes |
| M6 | Roomie 1.1.0 (Bills) released | Week 12 | 2 Dec | Commit “Add Household Bills feature (v1.1.0)”; test logs |
| M7 | Assessment 2 presentation | Week 12 (due 6 Dec 2026) | `[TO COMPLETE: date presented]` | Slide deck |
| M8 | Assessment 3 submission | Week 12 | `[TO COMPLETE: date]` | — |

## 5. Work breakdown: Sprint 4 (Household Bills)

| # | Task | Estimate | Actual | Depends on |
|---|---|---|---|---|
| 4.1 | Inspect the original project; fingerprint its files | 1 h | Done | — |
| 4.2 | Copy into a new folder, new Git repo, fresh `npm ci` | 0.5 h | Done | 4.1 |
| 4.3 | New Firebase project, web app, Firestore (Sydney), Auth | 0.5 h | Done (API enablement delay ~5 min) | 4.2 |
| 4.4 | Data model and bill maths (`types.ts`, `bills.ts`) | 1.5 h | Done | 4.1 |
| 4.5 | Store integration (listener, actions) | 1 h | Done | 4.4 |
| 4.6 | Screens: Bills tab, detail, form, Home card | 3 h | Done | 4.5 |
| 4.7 | Notifications and reminders | 0.5 h | Done | 4.5 |
| 4.8 | Security rules for `bills` | 1.5 h | Done | 4.4 |
| 4.9 | Unit tests (Jest) | 1 h | Done, 28/28 | 4.4 |
| 4.10 | Rules tests (emulator) and live self-check | 1.5 h | Live 10/10 done; emulator suite written, blocked by Java 21 | 4.3, 4.8 |
| 4.11 | Seed data with bills; deploy rules | 0.5 h | Done | 4.8 |
| 4.12 | Documentation (A–F, technical, user guide) | 4 h | Done | all |
| 4.13 | Presentation and speaker notes | 2 h | Done (screenshots to add) | 4.12 |
| 4.14 | On-device UAT; screenshots; reflection; rehearsal | 3 h | **P – student** | 4.6, 4.13 |

## 6. Resources

| Resource | Use | Cost |
|---|---|---|
| Developer / project manager: Roshan Bastakoti (one person) | All roles | Student time |
| MacBook (macOS), VS Code, Node.js 24, npm | Development | Owned / free |
| iPhone with Expo Go (SDK 58) | Device testing and demo | Owned / free |
| Expo SDK 58, Expo Router, React Native 0.88, TypeScript | App framework | Free |
| Firebase Spark plan: Auth, Cloud Firestore (two separate projects) | Backend | Free |
| Firebase CLI and Emulator Suite (needs Java 21+) | Deploy rules, rules tests | Free |
| Jest + jest-expo | Unit tests | Free |
| GitHub | Version control and submission | Free |
| Figma | UX design (Sprint 1) | Free tier |
| AI coding assistant | Pair programming, documentation drafting | Declared in the reflection / AI statement `[TO COMPLETE: per SAE policy]` |

## 7. Responsibilities

Roomie is an **individual** project. All roles below were held by one person, so "Responsible" and "Accountable" are the same in every row.

| Activity | Responsible / Accountable | Consulted | Informed |
|---|---|---|---|
| Scope, plan, risk register | Roshan | Lecturer(s) `[TO COMPLETE: names]` | Class (presentations) |
| UX design | Roshan | Peers (Assessment 1 feedback) `[TO COMPLETE]` | Lecturer |
| Development and testing | Roshan | — | — |
| Firebase administration | Roshan | — | — |
| Documentation and presentation | Roshan | Lecturer (brief) | Markers |

## 8. Dependencies

| Dependency | Type | Impact if it fails | Handling |
|---|---|---|---|
| Firebase services (Auth, Firestore) available | External | App can't log in or sync | Offline queue; error messages; free-tier limits checked |
| Expo Go supports SDK 58 on the demo phone | External | Can't open the app in class | Keep Expo Go updated; same Expo account on CLI and phone; backup screen recording |
| Network at uni (Expo dev server) | External | Phone can't reach the Mac | iPhone hotspot; `npm start` uses a tunnel |
| Firestore rules deployed before seeding | Internal | Seed fails with permission denied | `npm run deploy:firebase` before `npm run seed` |
| Bills feature depends on the house/member model | Internal | Wrong split participants | Reuses `houses.members`; the rules check membership |
| Java 21+ for the emulator | Tooling | Can't run the emulator rules suite | Live rules self-check used as interim evidence |
| Mobile Dev submission frozen | Constraint | Changes could affect a submitted assessment | Separate folder, repo and Firebase project; fingerprint check |

## 9. Risks (summary)

The full register is in [risk-management.md](risk-management.md). The top risks for Sprint 4:
1. Accidentally changing the submitted Mobile Development project or its Firebase project. *Mitigated: separate copy, new `.firebaserc` set before any CLI command, fingerprint verification.*
2. Incorrect bill calculations or double counting. *Mitigated: integer cents, one state per share, 28 unit tests.*
3. Security: housemates editing each other's shares, or outsiders reading bills. *Mitigated: rules plus 10 live refusals; 52-check emulator suite written.*
4. Deadline pressure. *Mitigated: the feature is limited to one clear increment; payment gateways and unequal splits are out of scope.*

## 10. Responses to peer feedback

`[TO COMPLETE]` The student must fill in this table from the actual Assessment 1 feedback. Nothing has been invented.

| Feedback received (who / when) | What it means for Roomie | Response / change made | Where it's evidenced |
|---|---|---|---|
| `[TO COMPLETE: feedback 1]` | | | |
| `[TO COMPLETE: feedback 2]` | | | |
| `[TO COMPLETE: feedback 3]` | | | |

*If feedback asked for clearer money tracking or bills, the Household Bills feature (FR-B1–B13) can be cited as the response. Only do this if the feedback actually said so.*
