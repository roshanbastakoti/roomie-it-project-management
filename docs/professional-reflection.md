# Professional Reflection – Roomie (IT Project Management, Assessment 3)

**Student:** Roshan Bastakoti · **Student ID:** `[TO COMPLETE]` · **Date:** `[TO COMPLETE]` · **Word count:** `[TO COMPLETE]`

> **How to use this draft.** It is written in the first person from the project's evidence: dated files, Git history, test results and the risk worksheet. Anything that depends on your own memory, feelings or feedback is left as a clearly marked `[TO COMPLETE: …]` placeholder. Don't submit it until every placeholder is replaced with what actually happened, or deleted. Rewrite sentences in your own voice where needed, and declare AI assistance as SAE policy requires (see §9).

## 1. Introduction

This reflection looks back on Roomie, a mobile app that helps students in share houses manage chores, shared purchases and household bills. I first designed and built Roomie for my Mobile Development subject. For IT Project Management I treated it as an IT project: I planned it in iterations, managed its risks, tested it and, in the final iteration, delivered a new Household Bills feature in a separate version of the app. I reflect on the main challenges, how Agile shaped the work, what I learned, how the project met the subject's learning outcomes, my presentation communication, peer feedback, and what I would improve.

## 2. The most significant challenges and how I overcame them

**Changing technology early.** I first planned Roomie in Flutter but moved to Expo and React Native around Week 4 (my first Expo commit is dated 10 October). This was a risk because I had to learn a new framework under time pressure. I reduced the risk by building a small, working foundation first (navigation and a design system from my Figma tokens) before adding features. `[TO COMPLETE: why you switched, in your own words, and how it felt]`

**Moving from local data to a real backend.** Up to Week 9, Roomie stored data on one phone. In Weeks 10–11 I replaced the local store with Firebase Authentication and Cloud Firestore so housemates could share live data. The hardest part was security: I had to write Firestore rules so that people could only see their own house and only change what they were allowed to. I also found that storing receipt photos in Firebase Storage would need the paid Blaze plan. Rather than drop receipts, I stored compressed photos in Firestore. This kept the project free and the feature intact.

**Avoiding duplicated work in the final increment.** For this subject I planned to add "shared expense management", but when I inspected the code I found that Roomie already split purchases and tracked balances. Instead I identified the real gap, **household bills**: no receipt, due dates, a payer who might not be the person entering the bill, and a status for each person on each bill. Checking the existing product before committing to a solution saved me from rebuilding something that already worked.

**Keeping two assessments separate.** My Mobile Development app had already been submitted, so I couldn't risk changing it. I made an independent copy with its own Git repository and its own Firebase project. I changed the Firebase target before running any command, and I verified afterwards with file fingerprints that the original was untouched.

**Tooling problems late in the project.** In Week 12 the test framework needed an extra package, the new Firebase project needed its Firestore API enabled before the database could be created, and the Firebase emulator now requires Java 21. I worked around these by adding a live security self-check to my seed script, and recorded the emulator tests as not yet run rather than claiming results I didn't have. `[TO COMPLETE: update if you later ran the emulator suite]`

## 3. How Agile methodology contributed to the project

In the Week 4 methodology activity I argued that a new mobile app suits Agile because requirements change and an MVP benefits from short feedback cycles. Roomie bore this out. I worked in five increments:
1. idea and stack
2. Figma design
3. a working app with local data
4. a Firebase backend
5. the Household Bills feature

Each increment ended with something I could run on my iPhone. That gave me real feedback early and meant I always had a working version to fall back on.

Agile also helped me control scope. I removed the shopping list in Week 5, deferred Firebase until the core screens worked, and left payment gateways, unequal splits and debt simplification out of the final increment. Because I worked alone, I adapted Agile rather than following Scrum exactly. I didn't hold stand-ups or estimate story points. Instead I kept a backlog in my project notes, reviewed each increment on a real device, and wrote down problems and fixes as informal retrospectives.

## 4. Lessons learned from applying Agile

- **Working software is the best progress report.** Having a runnable app at the end of each increment made it easy to show progress and to spot problems early.
- **Agile needs discipline when you work alone.** Without a team, nobody else enforces the review or the definition of done. Writing down a definition of done (works on the phone, typecheck, lint and tests pass, docs updated) helped. `[TO COMPLETE: one example where you skipped a step and what happened]`
- **Retrospective documentation is weaker than planning up front.** I wrote this project plan after much of the work was done. Next time I would keep a simple dated sprint log from Week 3 so the plan shows what was planned versus what happened as it happened.
- **Risk management and Agile support each other.** Re-scoring the Week 9 risk register at each increment made new risks visible quickly, such as Firebase costs and the risk of changing the original project.

## 5. How the project met the subject's learning outcomes

`[TO COMPLETE: copy the exact learning outcomes from the subject outline, then keep or adjust the evidence below.]`

| Learning outcome (from subject outline) | How Roomie demonstrates it | Evidence |
|---|---|---|
| `[LO1 – e.g. apply project management methodologies]` | Agile chosen with justification and applied over five increments | Methodology activity (Week 4); project-plan.md |
| `[LO2 – e.g. plan scope, time and resources]` | Scope, WBS, milestones, Gantt, resources | project-overview.md; project-plan.md |
| `[LO3 – e.g. identify and manage risk]` | Risk register from Week 9, updated with likelihood × impact, responses and contingencies | risk-management.md; Week 9 worksheet |
| `[LO4 – e.g. quality and testing]` | Unit tests, security-rule tests, separation checks, UAT plan | testing-report.md |
| `[LO5 – e.g. communicate with stakeholders]` | Stakeholder analysis; Assessment 1 and 2 presentations; documentation for developers and users | stakeholder-management.md; presentation/ |

## 6. Communication skills during the presentation

`[TO COMPLETE after presenting. Write about what actually happened. Some prompts:]`
- How I structured a 5–7 minute talk for an audience that included non-developers: problem → plan → challenges → solution → results.
- `[How the live demo or screenshots went]`
- `[Timing: did I finish within 5–7 minutes? What I cut or would cut.]`
- `[Questions I was asked and how I answered them]`
- `[One thing I would do differently next time, e.g. eye contact, pace, fewer words per slide]`

## 7. How peer feedback was addressed

`[TO COMPLETE: list the actual feedback from Assessment 1 (who / when) and what you changed. Don't invent feedback.]`

| Feedback | My response | Evidence |
|---|---|---|
| `[feedback 1]` | `[change made, or why not]` | `[file / slide]` |
| `[feedback 2]` | | |

## 8. Areas requiring further development, and improvements with more time

- **Testing with real users.** So far Roomie has been tested by me with three demo accounts on one phone. I would run the UAT script with real share-house students and change the design based on what they struggle with.
- **Automated security testing.** I would run the 52-check emulator suite automatically on every push to GitHub.
- **Fairer splits.** Real share houses often split rent by room size, so unequal or percentage splits would make the bills feature more useful.
- **Recurring bills and a move-out statement.** These would cut manual entry and make moving out cleaner.
- **Project-management practice.** I would keep a dated sprint log and a burndown from the start, and ask for peer feedback after every increment rather than only at assessments.
- `[TO COMPLETE: one personal skill you want to develop, e.g. estimating time more accurately]`

## 9. Conclusion and AI-use statement

Roomie began as a design exercise and became a working, secure, tested app with a clear project history. The most valuable lesson for me was that good project management is mostly about making change safe: choosing an iterative method, keeping risks visible, protecting what already works, and only claiming results I can prove. `[TO COMPLETE: one or two sentences in your own words on what you will take into future projects]`

**AI-use statement:** `[TO COMPLETE according to SAE policy. For example: "I used an AI coding assistant to help implement the Household Bills feature, write tests and draft documentation. I reviewed, tested and edited all output, and the decisions, testing on device and this reflection are my own."]`
