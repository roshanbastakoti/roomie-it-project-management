# Roomie – IT Project Management: Assessment 2 Speaker Notes

**Slides:** `final-presentation.pptx` (13 slides; the same notes are in each slide's Notes pane). **Target time:** about **6½ minutes** plus questions (the limit is 5–7). Each slide shows its time in brackets. You don't need to say every word; the **key points** are what matter.

## Before you present

1. **Replace the two "ADD SCREENSHOT" boxes on slide 7.** Run `npm run seed`, open the app on your iPhone, log in as `roshan@gmail.com` (password `123456`), and screenshot the **Bills** tab and the **Electricity** bill. In PowerPoint, insert each picture over its dashed box and delete the box.
2. On slide 13, replace `[add link once created]` with the GitHub link (or delete the line).
3. If you've since run the emulator tests or the UAT, update slide 9 (and the notes).
4. Check the slides fit **5–7 minutes**: rehearse 2–3 times with a timer.
5. For a live demo (optional, ~30 s on slide 7):
   - Turn on the iPhone hotspot and run `npm run seed` the same day.
   - In the project folder, run `npx expo start` (or `npm start` for the tunnel).
   - Make sure Expo Go and the CLI are signed in to the same Expo account.
   - If anything fails, carry on with the slides; nothing depends on the demo.

| Assessment requirement | Slide(s) |
|---|---|
| 1. Introduction | 1 |
| 2. Problem statement | 2 |
| 3. Background information | 3 (and 4: how it was planned and managed) |
| 4. Issues encountered | 5 |
| 5. Proposed solutions | 6 |
| 6. Solution implementation | 7, 8 (and 9: testing and outcomes) |
| 7. Areas for further development | 10 |
| 8. Conclusion | 11 |
| 9. Questions and discussion | 12 |
| 10. Submission of the presentation | 13 |

---

## Slide 1 – Introduction (~25 s)

> Hi, I'm Roshan. This is **Roomie**, a mobile app that helps students in share houses manage chores, shared purchases and household bills.
> In my earlier subject I designed and built the app. Today I'm presenting it **as an IT project**: the problem, how I planned and managed it with Agile, the issues I hit, the new Household Bills feature I delivered in the final iteration, how I tested it, and what comes next.

**Key points:** what Roomie is · presented as an IT project, not just code.

## Slide 2 – Problem statement (~35 s)

> The problem is simple: share houses run on group chats and memory.
> Three things cause friction: **chores**, **things one person buys for everyone**, and **bills** like rent and electricity.
> Roomie 1.0 already handled chores and receipt-backed purchases. But bills were a gap. They usually arrive by email, so there's no receipt to photograph. They have a due date. And the person who pays isn't always the person entering it. Housemates want to see, for each bill, who has paid back and who hasn't. That's the problem this final iteration solved.

**Key points:** three sources of friction · bills were the remaining gap.

## Slide 3 – Background (~35 s)

> Some background. I ran Roomie in **five increments**.
> In Week 4, a methodology activity for this subject led me to choose **Agile**, because a new app's requirements change. And they did: I swapped Flutter for Expo early, then designed it in Figma, built a working app with local data, and in Weeks 10 and 11 moved it onto Firebase so housemates share live data.
> Week 12 is this subject's increment: a separate version of the project with the new Household Bills feature. Each increment ended with something running on my phone.

**Key points:** five increments · Agile chosen in Week 4 · always a working app.

## Slide 4 – Planning and risk management (~40 s)

> How was it managed? I **adapted Agile for one person**. I didn't have a team for stand-ups, so I kept a backlog in my project notes, ended every increment with a working app on my phone, and used a simple definition of done.
> **Risk management** ran alongside. My risk register started in Week 9, and I re-scored it each increment. On the right are the top risks for this final increment, scored likelihood times impact: deadline pressure, wrong calculations, security, and accidentally breaking the app I'd already submitted. Each had a concrete response, and I'll show the evidence on the testing slide.

**Key points:** solo Agile (backlog, increments, definition of done) · risk register with scores and responses.

## Slide 5 – Issues encountered (~35 s)

> These are the main issues I hit.
> Early on I **changed frameworks**. Then I had to move from **data on one phone to shared live data**, which brought authentication and security into scope. **Firebase Storage needed a paid plan.**
> In this subject's increment, the **expense feature I'd planned already existed** in my app. I also had to **protect my Mobile Development submission** from any change. And late in the project, **several tools changed under me**: the test framework, a Firebase API setting and the emulator's Java version.

## Slide 6 – Proposed solutions (~35 s)

> For each issue I chose a response and checked the result.
> The key one is highlighted. Instead of rebuilding what already worked, I **inspected the code and found the real gap**: household bills. That became the new feature.
> To protect my submitted app, I built an **independent copy** with its own folder, Git repository and Firebase project, and verified that the original didn't change.
> Agile also meant deciding **what not to do**: no payment gateway, no unequal splits and no debt simplification in this increment.

## Slide 7 – Solution implementation: Household Bills (~45 s)

> Here's the new feature. Take the example from my brief: a **$120 electricity bill** that Roshan paid, split three ways. Each share is **$40**. Roshan's own share counts as paid because he paid the whole bill, so he's **owed $80**, and Mek and Zing **owe $40 each**.
> Every share has **exactly one status**: owes, says they paid, or paid. Mek taps "I've paid my share", and **only Roshan, the payer, can confirm it**. Because a share is only ever in one state, and bills are settled separately from purchases, **nothing is counted twice**.
> Unlike purchases, bills need no receipt, have a bill date and a due date, the payer can be any housemate, and there are reminders and a history.

*Optional live demo (~30 s):* log in as `mek@gmail.com` → Bills → Electricity → **I've paid my $40.00 share**. Then log out, log in as `roshan@gmail.com` → Bills → **Got it**.

## Slide 8 – Firebase and security rules (~35 s)

> Technically, the feature **reuses the existing Firebase setup**. The app listens live to a new "bills" collection in Cloud Firestore, linked to the house and its members. This version has **its own Firebase project**, with the data stored in Sydney.
> The important part for risk is on the right. These are **enforced by Firestore security rules on the server**, so even a modified app can't break them: only housemates see a house's bills, every field is validated, you can only mark your own share, only the payer confirms, and amounts lock once someone has paid.

## Slide 9 – Testing and outcomes (~35 s)

> Testing. **28 automated unit tests pass**, including the $120 example and rounding cases like $100 split three ways.
> Against the live Firebase project, **ten forbidden actions were all refused**, such as Mek confirming his own payment or a negative amount.
> And all **63 files of my original Mobile Development app were verified unchanged**.
> To be honest about the gaps: a fuller **52-check emulator suite is written but needs Java 21** to run, and **on-device user acceptance testing** of Bills is still to do.

*Update this slide and these lines if you've run those tests before presenting.*

## Slide 10 – Areas for further development (~25 s)

> With more time, the first two priorities, in coral, are about **quality**: running the security tests automatically on every push, and testing with real share-house students.
> Then **features**: unequal splits, because rent is often split by room size; bills that repeat on their own; fewer transfers through debt simplification; and handling a payer who moves out.

## Slide 11 – Conclusion (~25 s)

> To conclude: Roomie now covers all three sources of share-house friction. **Agile increments** meant I always had a working app, and **risk management** kept change safe, including protecting the project I'd already submitted.
> The main thing I learned is that **good project management is mostly about making change safe**, and only claiming results you can prove.

## Slide 12 – Questions and discussion

> Thank you. I'm happy to take questions or show the app.

Prepared answers:
- **Why keep bills separate from purchases?** Bills are paid back bill by bill, with a status for each person. Purchases use one running balance. Keeping them apart means a payment can never be counted twice.
- **Why no payment gateway?** It was out of scope and a large security and compliance risk. Roomie records payments; people pay through their bank (PayID).
- **Was it really Agile if you worked alone?** It was adapted: increments, a backlog, reviews on a real device, and retrospectives in my notes, but no stand-ups or velocity.
- **How do you know the original app wasn't changed?** I took SHA-256 fingerprints of all 63 files and its Git state before and after. They're identical, and it uses a different Firebase project.
- **What would you do differently?** Keep a dated sprint log from Week 3 instead of reconstructing the plan, and get user feedback after every increment.
- **Who are Mek and Zing?** Demo accounts in a test Firebase project, used to simulate three housemates. `[Adjust if they're real people who tested it.]`

## Slide 13 – Submission (~15 s)

> Finally, what I'm submitting: the presentation and speaker notes, the full documentation set in the docs folder, the source code on GitHub, and the running app on its own Firebase project.

---

**Timing total:** 25 + 35 + 35 + 40 + 35 + 35 + 45 + 35 + 35 + 25 + 25 + 15 = **385 s ≈ 6 min 25 s** (without the live demo). If you add the 30 s demo, shorten slides 5 and 6 to about 25 s each.
