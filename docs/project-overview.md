# A. Project Overview – Roomie

**Project:** Roomie – IT Project Management · **Version:** 1.1.0 · **Prepared by:** Roshan Bastakoti · **Date:** 2 December 2026

> **How to read these documents.** Each document separates three kinds of statement:
> - **Actual:** done and backed by evidence (a file, a dated artefact, a Git commit or a test log).
> - **Planned / retrospective:** a plan written down after the fact, or work proposed for later.
> - **`[TO COMPLETE]`:** personal information only the student can supply (for example lecturer names or feedback received).
>
> Nothing here describes a meeting, approval, piece of feedback or team member that can't be evidenced.

## 1. Introduction

Roomie is a mobile app (iOS and Android, built with Expo / React Native and Firebase) for students who live in share houses. It brings the three main sources of friction in shared living into one place:

1. **Chores:** who's doing what, and whose turn is next.
2. **Shared purchases:** groceries and household items bought by one person for everyone.
3. **Household bills:** rent, electricity, gas, water and internet, which one person pays and everyone else repays.

Roomie was first designed and built for the Mobile Development subject (a Figma prototype, then a working app with Firebase). This IT Project Management version treats Roomie as an **IT project to be planned, managed, delivered and reviewed**. It also adds one new feature, **Household Bills**, delivered as a final Agile iteration.

## 2. Background

- Many university students in Sydney live in share houses with people they didn't know before. Costs and chores are usually tracked in group chats, notes apps or memory.
- Three earlier ideas were considered and dropped before Roomie: *VisaWage*, *SettleTrack* and a Flutter build of Roomie *(Actual: recorded in the project handover notes)*.
- In Week 4 (8 Oct 2026) a methodology activity for this subject concluded that **Agile** suits a new mobile app, because requirements change and an MVP benefits from short feedback cycles *(Actual: `Flip_Time_Methodology_Match-Up_Roshan_1036624.pdf`)*. That decision shaped how Roomie was delivered.
- The working Roomie app (version 1.0.0) was completed for Mobile Development with Firebase Authentication, Cloud Firestore, receipt photos and notifications *(Actual: Mobile Development project, last changed 25 Nov 2026)*.
- The Roomie concept was presented in IT Project Management Assessment 1 *(Actual, as stated by the student. Date and feedback: `[TO COMPLETE]`)*.

## 3. Problem statement

> Students in share houses have no single, fair and trusted record of who does which chore, who paid for what, and who still owes money for household bills. Tracking this in group chats and memory causes forgotten chores, rounding disputes, double-counted payments and awkward conversations about money.

The app version 1.0.0 already solved chores and ad-hoc purchases (each needing a receipt photo). Household **bills** were still a gap:

- Bills such as rent or electricity usually arrive by email or online, so there is no paper receipt to photograph. Roomie 1.0 required one.
- A bill has a **due date** that housemates need to pay their share by. Purchases had none.
- Housemates want to know, **for each bill**, who has paid their share and who hasn't. Purchases only showed a single running balance per person.
- One person often pays the provider on behalf of the house, and that isn't always the person entering it into the app.

## 4. Project objectives

| # | Objective (SMART) | Measure | Status |
|---|---|---|---|
| O1 | Create an independent IT PM copy of Roomie by Week 12 without changing the Mobile Development project | Original's file fingerprints and Git status identical before and after; separate Git repo and Firebase project | **Met**: see testing-report §8 |
| O2 | Deliver a Household Bills feature by Week 12 that lets housemates record a bill, split it equally and track each person's share | Feature works against real Firebase data; acceptance criteria in §7 | **Met** in code, unit tests and live Firebase checks. On-device user acceptance testing still needs to be done by the student (testing-report §7) |
| O3 | Keep calculations exact: no rounding drift or double counting | Unit tests for splits, leftover cents and share states | **Met**: 28/28 unit tests pass |
| O4 | Keep each household's data private | Security rules refuse outsiders and invalid writes | **Met** on the live project (10/10 refusals). The emulator suite (52 checks) is written but not yet run (needs Java 21) |
| O5 | Produce Assessment 2 and 3 deliverables (presentation, plan, risk, testing, technical docs, reflection) | Files present in `docs/` and `presentation/` | **Met**, except for personal sections marked `[TO COMPLETE]` |

## 5. Target users

| User group | Needs | How Roomie helps |
|---|---|---|
| Students in share houses (primary) | Fair chores, clear money, little effort | Rotating chores, receipt-backed purchases, bills with per-person status |
| The housemate who pays the bills (often the lease holder) | Getting paid back without chasing people | Sees who still owes; confirms payments; reminders go to the people who owe |
| House admin (whoever set up the house) | Managing who lives there | Invite codes, remove a housemate, hand over admin |
| New housemates joining mid-lease | Quick onboarding | Join with a 6-character code; sees current bills and chores |

*The demo accounts (Roshan, Mek, Zing) are test personas in a test Firebase project, not research participants.*

## 6. Project scope

**In scope (this version)**
- Every feature of Roomie 1.0.0, unchanged.
- Household Bills: create, edit, delete (with rules), equal split, payer selection, bill and due dates, per-person share status, payer confirmation, history, overdue display, reminders and notifications.
- Firebase security rules, unit tests, rules tests, seed data.
- A separate Firebase project and Git repository for the IT PM version.
- Project-management and technical documentation, the Assessment 2 presentation and the Assessment 3 reflection.

**Out of scope**
- Payment gateways or moving money (Roomie records payments only; housemates pay through their bank or PayID).
- Unequal or percentage splits, multiple currencies, debt simplification across three or more people.
- Remote push notifications (need a paid Apple Developer account and a development build).
- App Store / Play Store publishing.
- Any change to the Mobile Development project or its Firebase project.

## 7. Functional requirements

Existing (FR-E) requirements are carried over from Roomie 1.0.0. New (FR-B) requirements are for Household Bills.

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-E1 | Sign up, log in and stay logged in | Must | Existing |
| FR-E2 | Create a house or join with an invite code | Must | Existing |
| FR-E3 | Chores with rotation, due dates and reminders | Must | Existing |
| FR-E4 | Purchases with receipt photo, equal split, running balances, settle up | Must | Existing |
| FR-E5 | Admin: make admin, remove housemate, new invite code | Should | Existing |
| FR-B1 | Add a bill with type, title, optional notes, amount (AUD), bill date and due date | Must | Done |
| FR-B2 | Choose which housemate paid the bill | Must | Done |
| FR-B3 | Split the bill equally between chosen housemates, in whole cents; the payer covers leftover cents | Must | Done |
| FR-B4 | Show each member's share and status (owes / says they paid / paid) | Must | Done |
| FR-B5 | Show my unpaid shares, what I'm owed, and payments waiting for my confirmation | Must | Done |
| FR-B6 | A housemate marks "I've paid my share"; only the payer confirms or rejects it | Must | Done |
| FR-B7 | Show open bills, overdue bills and a history of settled bills | Must | Done |
| FR-B8 | Validate required fields, amount (0 < amount ≤ 100,000, max 2 decimals), real dates, due date ≥ bill date | Must | Done |
| FR-B9 | Loading, empty and error states on the Bills screen | Must | Done |
| FR-B10 | Edit a bill (creator or payer); lock amount, payer and split once anyone has paid | Should | Done |
| FR-B11 | Delete a bill (creator or payer) only while no payment has been confirmed | Should | Done |
| FR-B12 | Reminders before the due date; notifications for new bills and payment updates | Could | Done (local notifications) |
| FR-B13 | "Add next month's bill" copy | Could | Done |

## 8. Non-functional requirements

| ID | Category | Requirement | How it's met |
|---|---|---|---|
| NFR-1 | Security / privacy | Users can only read and write their own household's data | `firestore.rules` (membership checks on every collection); tested |
| NFR-2 | Integrity | Money is calculated in integer cents; no double counting | `money.ts` and `bills.ts`; each share has exactly one state; unit tests |
| NFR-3 | Usability | Consistent with the existing Roomie design (colours, Inter font, components) | Reuses `theme.ts` and `components/ui.tsx` |
| NFR-4 | Performance | Live updates appear on other phones in about a second | Firestore snapshot listeners; writes applied locally first |
| NFR-5 | Reliability | Works with a poor connection; failed writes are reported | Firestore offline queue; `commitOrQueue` and an error alert |
| NFR-6 | Compatibility | Runs in Expo Go on iOS and Android with no extra native modules | No new native dependencies; date picker built from buttons |
| NFR-7 | Maintainability | Pure logic separated from UI and Firebase; typed; linted; tested | `store/bills.ts`; TypeScript; ESLint; Jest |
| NFR-8 | Cost | Stays on the free Firebase Spark plan | No Firebase Storage or Cloud Functions |
| NFR-9 | Data residency | Data stored in Australia | Firestore `australia-southeast1` (Sydney) |
| NFR-10 | Accessibility | Buttons have accessibility labels and roles; touch targets ≥ 36 pt | Implemented in new components |

## 9. Project deliverables

| Deliverable | Location | Status |
|---|---|---|
| Independent IT PM project folder and Git repository | `Project Management/Roomie-IT-Project-Management/` | Done |
| Separate Firebase project (Auth, Firestore in Sydney, rules) | `roomie-itpm-rgwgi` | Done |
| Household Bills feature | `src/` | Done |
| Automated tests and evidence | `__tests__/`, `scripts/`, `docs/evidence/` | Done (emulator suite pending Java 21) |
| Project plan, risk, stakeholder, testing, closure docs | `docs/` | Done |
| Technical documentation and user guide | `docs/technical-documentation.md`, `docs/user-guide.md` | Done |
| Assessment 2 presentation and speaker notes | `presentation/` | Done (app screenshots to add) |
| Assessment 3 professional reflection | `docs/professional-reflection.md` | Draft with `[TO COMPLETE]` placeholders |
| GitHub repository | — | Ready to create; not created (needs the student's approval) |
