# D. Stakeholder and Resource Management

**Project:** Roomie – IT Project Management · **Version:** 1.1.0 · **Prepared by:** Roshan Bastakoti · **Date:** 2 December 2026

> Roomie is an individual university project. No sponsor, client or team members were involved beyond those listed. Names and contact details of staff and peers are left as `[TO COMPLETE]`.

## 1. Stakeholders

| Stakeholder | Role / interest | Influence | Interest | Engagement strategy | Actual engagement (evidence) |
|---|---|---|---|---|---|
| Roshan Bastakoti | Project manager, developer, designer, tester | High | High | Manage closely (owner) | All artefacts |
| IT Project Management lecturer `[TO COMPLETE: name]` | Sets the brief, assesses Assessments 1–3 | High | Medium | Keep satisfied: follow the brief, submit on time, ask questions in class | Assessment 1 presented `[TO COMPLETE: date, feedback]` |
| Mobile Development lecturer `[TO COMPLETE: name]` | Assessed the original app | Medium | Low (for this version) | Keep informed: the original project is left untouched | Mobile Dev submissions (Oct–Nov) |
| Classmates / peers | Give feedback in presentations; future users | Low | Medium | Keep informed: presentations, Q&A | Peer feedback `[TO COMPLETE]` |
| Target users: students in share houses | Use the app; want fairness and little effort | Medium | High | Consult when possible; UAT | **Not yet formally consulted.** UAT script prepared (testing-report §7) |
| Housemate who pays bills / lease holder | Wants to be repaid without chasing | Medium | High | Design for: payer-only confirmation, reminders | Represented by the "Roshan" demo persona |
| SAE University College | Academic integrity, AI-use policy | High | Low | Comply: declare AI use | `[TO COMPLETE: AI-use declaration]` |
| Third-party platforms: Google Firebase, Expo, Apple/Google app stores | Provide services and platform rules | Medium | Low | Monitor: free-tier limits, SDK changes, Expo Go account rules | Spark plan; Expo SDK 58 |

### Power–interest grid

| | Low interest | High interest |
|---|---|---|
| **High power** | SAE (comply), Firebase/Expo (monitor) | **Lecturers** (manage closely) |
| **Low power** | — | Students / housemates, peers (keep informed, consult) |

## 2. Target users

These are described in [project-overview.md §5](project-overview.md#5-target-users). The demo personas used in testing are:

| Persona | Demo account | Represents |
|---|---|---|
| Roshan (admin) | roshan@gmail.com | House admin who pays rent and electricity |
| Mek | mek@gmail.com | Housemate who pays the water bill and repays promptly |
| Zing | zing@gmail.com | Housemate who pays internet; has no PayID yet |

These are test accounts in the IT PM Firebase project (`roomie-itpm-rgwgi`), not real users.

## 3. Resources

### Human resources

| Role | Person | Allocation |
|---|---|---|
| Project manager | Roshan Bastakoti | Part-time alongside other subjects |
| Developer (front end, back end) | Roshan Bastakoti | As above |
| UX designer | Roshan Bastakoti | Sprint 1 (Figma) |
| Tester | Roshan Bastakoti | Each sprint; UAT in Week 12 |
| AI pair-programming assistant | AI coding assistant | Used for implementation and documentation drafting; must be declared `[TO COMPLETE]` |

### Technical resources and Firebase services

| Resource | Purpose | Plan / version |
|---|---|---|
| Firebase project **roomie-itpm-rgwgi** (IT PM) | Backend for this version only | Spark (free) |
| Firebase Authentication | Email/password accounts, persisted sessions | Enabled by `npm run deploy:firebase` |
| Cloud Firestore (`australia-southeast1`) | `users`, `houses`, `invites`, `chores`, `expenses`, `receipts`, `settlements`, **`bills`** | Default database |
| Firestore Security Rules | Access control and validation | `firestore.rules` |
| Firebase Emulator Suite | Offline rules testing | firebase-tools (latest); needs Java 21+ |
| Firebase project **roomie-b59ac** (Mobile Dev) | **Not used by this version.** Listed only to show the separation | Untouched |

### Software and development tools

| Tool | Use |
|---|---|
| macOS, Visual Studio Code | Development environment |
| Node.js 24, npm | Runtime and package manager |
| Expo SDK 58, Expo CLI, Expo Router, Expo Go | Framework, dev server, navigation, on-device testing |
| React Native 0.88, React 19, TypeScript 6 | UI and language |
| Firebase JS SDK 13 | Auth and Firestore client |
| expo-notifications, expo-image-picker, expo-image-manipulator, expo-clipboard | Reminders, receipts, PayID copy |
| Jest 30 + jest-expo | Unit testing |
| ESLint (eslint-config-expo) | Linting |
| Git and GitHub | Version control, submission |
| Figma | UX design and prototype (Sprint 1) |
| Microsoft PowerPoint / Keynote | Presentation |
| AI coding assistant | Pair programming and drafting (declared) |

## 4. Roles and responsibilities (actual arrangement)

Roomie was planned, built, tested and documented by **one student**. There were no other developers or clients. The RACI in [project-plan.md §7](project-plan.md#7-responsibilities) shows that every role was held by Roshan, with lecturers consulted through the assessment briefs and class sessions.

## 5. Communication plan

| Audience | What | How | When |
|---|---|---|---|
| Lecturer | Progress, deliverables | Class sessions, assessment submissions | Assessments 1–3 |
| Peers | Project concept and outcome | In-class presentations, Q&A | Assessment 1, Assessment 2 |
| Future developers / markers | How to install, run, test | README, `docs/`, GitHub repository | At submission |
| Users (housemates) | How to use bills | In-app text, `docs/user-guide.md` | At release |
