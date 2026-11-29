# 05 — Open Questions

> Last updated: 2026-11-28. Answered questions are kept for reference.

## Answered (2026-11-28)

| #   | Question                                             | Answer                                                                        | Consequence                                                                                                                   |
| --- | ---------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Mac available?                                       | Yes, but used sparingly; main development on Windows                          | Stay with Expo. The Mac is only used for occasional device installs (see architecture §2)                                     |
| Q2  | MVP module                                           | **Gym Logger**                                                                | Phase 1 = Gym Logger v1                                                                                                       |
| Q3  | Local-only MVP?                                      | Yes                                                                           | No Supabase until Phase 3                                                                                                     |
| Q4  | Paid Apple Developer account?                        | Not planned for the foreseeable future                                        | Free distribution only: Expo Go + free Mac provisioning. No TestFlight, no EAS device builds, no App Store until this changes |
| Q5  | Units & locale                                       | kg, GBP, week starts Monday (metric recipes assumed)                          | Defaults in Settings                                                                                                          |
| Q6  | Devices                                              | iPhone only                                                                   | —                                                                                                                             |
| Q7  | Sharing                                              | None for now                                                                  | Single-user data model                                                                                                        |
| Q8  | Gym equipment                                        | Mostly barbell and machines                                                   | Exercise library seeded with barbell/machine/dumbbell lifts; `weight_reps` is the main tracking type                          |
| Q9  | Daily Learning content                               | AI-generated                                                                  | Built: 30-lesson Java starter pack written by Claude, bundled (decision 23); generator script later                           |
| Q10 | Breakdance roadmap                                   | Starter tree (editable)                                                       | Built: 34-move starter tree, editable (decision 22)                                                                           |
| Q11 | Food macros & budget                                 | Nice to have, not essential                                                   | Moved to Food v2                                                                                                              |
| Q12 | Recurrence complexity; habits in Tasks or Goals      | Undecided                                                                     | Revisit when scoping Phase 2                                                                                                  |
| Q13 | Home screen with all progress                        | Yes                                                                           | Built 2026-11-29: Home tab with a today card per module; Settings moved behind a gear button (decision #25)                   |
| Q14 | Face ID lock                                         | Not needed                                                                    | Dropped                                                                                                                       |
| Q15 | Crash reporting                                      | Yes                                                                           | Sentry (free tier) with PII scrubbing, added in Phase 0                                                                       |
| Q16 | Day boundary                                         | Midnight                                                                      | Local calendar day = 00:00–23:59                                                                                              |
| Q17 | GitHub repo                                          | **Public**                                                                    | Strict secrets hygiene; no personal data in seeds/fixtures/exports (see architecture §6)                                      |
| Q18 | App name                                             | Not yet                                                                       | Working name "Personal OS"                                                                                                    |
| Q21 | Distribution: free and permanent, with notifications | Must be free and permanent on the iPhone                                      | **PWA** (decision #15). Native/Expo dropped; Q1/Q4 consequences above are superseded                                          |
| Q22 | Which notifications matter?                          | Daily learning, grocery shopping reminder, "not opened today" streak reminder | Web push from a Cloudflare Worker (Phase 3)                                                                                   |
| Q23 | Use the app on the PC too?                           | Yes                                                                           | Responsive layout; sync moves to Phase 2                                                                                      |
| Q24 | Local database                                       | Dexie (recommendation accepted with "let's start")                            | Decision #16                                                                                                                  |

## Still open

| #   | Question                                                                                             | Recommendation                                                               |
| --- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Q19 | **Licence for the public repo:** MIT (anyone may reuse) or none (code visible, all rights reserved)? | None for now. You can add MIT later, but you can't take it back once granted |
| Q20 | **AI provider for learning content generation** (generation runs on your computer, not in the app)   | Claude API; decide in Phase 7                                                |
| Q12 | Recurrence and habits placement                                                                      | Decide in Phase 2                                                            |
| Q18 | App name & bundle ID                                                                                 | Before the first free-provisioning install (end of Phase 0)                  |
