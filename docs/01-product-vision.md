# 01 — Product Vision & Requirements Analysis

> Status: **Draft for review** · Last updated: 2026-11-28

## 1. Vision

Personal OS is an iOS-first app that helps one person organise their life, remove friction from everyday activities and make steady, visible progress towards long-term goals.

It is a set of **separate but connected modules** that share one design language, one data layer and one idea of "progress":

| Module           | Core job                                                               | Primary interaction                                    |
| ---------------- | ---------------------------------------------------------------------- | ------------------------------------------------------ |
| Food             | Decide what to eat, buy what's needed, waste less, spend within budget | Weekly planning (Sunday), shopping (in-store), cooking |
| Gym              | Log training fast and see that it's working                            | In-session logging, one-handed, often offline          |
| Breakdance       | Know what to practise next and see skills improve                      | Practice sessions, video review                        |
| Daily Learning   | Learn one software engineering / Java topic per day                    | 5–15 min daily session                                 |
| Tasks            | Capture and complete to-dos, recurring tasks and habits                | Quick capture, daily review                            |
| Goals & Progress | Turn activity in all modules into visible progress                     | Weekly/monthly review, dashboard                       |

### What makes it more than six apps in one

The connecting idea is that **every module produces activity**, and **Goals & Progress consumes it**. A squat PR, a completed practice session, a quiz streak or a week under grocery budget can all count towards a goal without the user entering it twice. That connection is the product's real differentiator and must be designed in from the start (see the `activity_log` table in [03-database-design.md](03-database-design.md)), even though the Goals module itself is built later.

## 2. Product principles

1. **Fast capture beats rich features.** Logging a set or adding a task should take seconds and work one-handed.
2. **Offline by default.** The phone is the source of truth; the network is an optional extra.
3. **Native iOS feel.** Native navigation, large titles, haptics, SF Symbols, Dynamic Type, dark mode.
4. **One design system.** Every module uses the same components, spacing, typography and patterns.
5. **Your data is yours.** Private by default, exportable at any time, no third-party tracking.
6. **Build only what's agreed.** Each feature is agreed before it's built; no speculative features.

## 3. Missing requirements (need decisions)

These are gaps in the current vision. Each is tracked with a recommendation in [05-open-questions.md](05-open-questions.md).

### Platform & audience

- **Devices:** iPhone only, or also iPad, Apple Watch (very useful for gym logging), Mac or web?
- **Development hardware:** this project folder is on Windows. Is a Mac available? This significantly affects the stack (see the architecture doc).
- **Single user vs. App Store:** personal use first is clear, but "possibly publish" affects auth, onboarding, multi-tenancy, privacy policy and content licensing. We should design for it without building for it.
- **Sharing:** will anyone else ever use your data (e.g. a partner sharing shopping lists or a meal plan)? Shared data is a big architectural jump.

### Localisation & units

- Weight units (kg / lb), measurement units for recipes (metric / imperial / cups), currency for grocery budgets (GBP?), date format, first day of the week.
- **Day boundary:** when does "today" end for habits and daily learning? (Midnight, or e.g. 3 am for late sessions?)

### Per-module gaps

- **Food:** nutrition/macro tracking in or out? Recipe import from URLs? Barcode scanning? How is the grocery budget measured: estimated from the shopping list, or actual spend entered after shopping? Household size / portions?
- **Gym:** which exercise types (strength only, or cardio, bodyweight, timed holds)? Workout templates/programmes? Rest timer? Body weight / measurements? Apple Health integration?
- **Breakdance:** who defines the skill roadmap — you, or a built-in starter tree? What do "progress levels" mean (e.g. 0 Not started → 5 Battle-ready)? Videos: recorded in-app or imported from Photos? Compared side-by-side, overlaid, or frame-synced?
- **Daily Learning:** where does the content come from — written by you, bundled curated content, or AI-generated? Do coding exercises need to _run_ Java code (requires a remote execution service; it cannot run on-device on iOS) or can they be "predict the output / spot the bug / fill the gap" style? Spaced repetition for review?
- **Tasks:** how complex must recurrence be ("every weekday", "last Friday of the month", "3 days after completion")? Notifications/reminders at a time and/or location? Integration with Apple Reminders/Calendar? Are habits part of Tasks or Goals?
- **Goals:** how is progress measured — manual check-ins, automatic from module data, or both? Goal areas/categories? Review cadence (weekly review ritual)?

### Cross-cutting

- **Home / Today screen:** a single screen showing today's meals, workout, tasks, habits and learning topic is probably the most valuable screen in the app. Is it wanted?
- **Search** across modules?
- **Notifications** policy: which modules are allowed to notify, and how often?
- **Backup & export** expectations (format, frequency).
- **App lock** with Face ID?
- **Accessibility** target (Dynamic Type, VoiceOver) — recommended as a baseline requirement.

## 4. Key technical challenges

| #   | Challenge                           | Why it's hard                                                                                                                        | Mitigation                                                                                        |
| --- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| 1   | **Scope** — six modules is six apps | Risk of never finishing anything; inconsistency                                                                                      | Narrow MVP, one module at a time, shared design system first                                      |
| 2   | **iOS development from Windows**    | No Xcode/simulator on Windows; native debugging is hard                                                                              | Expo + EAS cloud builds + physical iPhone; stay in Expo Go as long as possible                    |
| 3   | **Offline + sync**                  | Conflict resolution, deletes, clock skew, migrations on both sides                                                                   | Local-first schema (UUIDs, timestamps, soft deletes) from day 1; add sync as a dedicated phase    |
| 4   | **On-device schema migrations**     | A bad migration can destroy personal data with no server copy                                                                        | Versioned migrations, migration tests, automatic pre-migration backup, export                     |
| 5   | **Video (Breakdance)**              | Large files, storage, memory, frame-accurate synced playback                                                                         | Store files locally, DB stores references only; cloud video postponed                             |
| 6   | **Running code (Learning)**         | There is no practical JVM on iOS, so Java can't be compiled/run on-device; a remote sandbox adds a server, cost and abuse protection | Exercise types that don't need execution; remote sandbox only if truly needed                     |
| 7   | **Recurrence & notifications**      | RRULE complexity; iOS caps pending local notifications at 64                                                                         | Limited recurrence set; schedule a rolling window of notifications                                |
| 8   | **Unit conversion (Food)**          | "2 cloves + 50 g garlic" don't add up; cups vs grams                                                                                 | Canonical units per ingredient; aggregate only compatible units; show others separately           |
| 9   | **Cross-module coupling**           | Goals needs data from every module; easy to create spaghetti dependencies                                                            | Modules publish to a shared activity log via a defined interface; lint-enforced import boundaries |
| 10  | **Native iOS extras**               | Widgets, Live Activities, HealthKit, Watch need native targets                                                                       | Postpone; Expo config plugins / native targets when needed (requires dev builds)                  |
| 11  | **App Store compliance (later)**    | Sign in with Apple, privacy labels, account deletion, content rights                                                                 | Keep in mind; addressed in the App Store readiness phase                                          |
