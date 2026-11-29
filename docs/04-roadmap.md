# 04 — Roadmap, MVP & Deferred Features

> Status: **Accepted (PWA approach)** · Last updated: 2026-11-28

## 1. Phases

| Phase | Name                        | Outcome                                                                                                                            |
| ----- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **0** | **Foundations / POC**       | Installable, offline PWA shell on your iPhone and PC; local DB; settings; export                                                   |
| **1** | **MVP — Gym Logger**        | You log every real workout in the app                                                                                              |
| 2     | Accounts & Sync             | Login, sync via Cloudflare Worker + D1; data shared between iPhone and PC and backed up                                            |
| 3     | Reminders                   | Web push: daily learning, grocery reminder, streak protection                                                                      |
| 4     | Tasks & Habits              | To-dos, recurring tasks, habits (recurrence and habits placement decided here, Q12)                                                |
| 5     | Food                        | **v1 built 2026-11-28 (brought forward):** recipes → weekly plan → shopping list. Next: freezer, budget, macros                    |
| 6     | Goals & Progress + **Home** | **Home built 2026-11-29 (brought forward):** today card per module, Settings behind a gear. Next: goals linked to module metrics   |
| 7     | Daily Learning              | **v1 built 2026-11-29 (brought forward):** 30 Java lessons, daily quiz, spaced review, streak. Next: more tracks, generator script |
| 8     | Breakdance                  | **v1 built 2026-11-29 (brought forward):** editable starter tree, practice log, local video & side-by-side compare                 |
| 9     | Polish & wide screens       | Desktop sidebar layout, accessibility audit, performance                                                                           |

Each phase ends with: agreed scope → implementation → tests → deploy → device checklist on iPhone and PC → doc update.

## 2. Phase 0 — Foundations / POC

**Goal:** prove that the platform works on your iPhone before building features.

- Vite + React + TypeScript (strict), React Router, CSS Modules + design tokens.
- ESLint (with import-boundary rules), Prettier, Vitest; GitHub Actions CI.
- `core/db`: Dexie database v1 with `settings` and `activityLog` tables.
- `core/lib`: UUIDv7 ids, local-date helpers, kg/lb conversion, money (pence) formatting.
- `core/activity`: `recordActivity()`.
- `core/storage`: request persistent storage; show the storage estimate.
- `core/export`: JSON export via the share sheet (falls back to download).
- `core/monitoring`: Sentry, only active when `VITE_SENTRY_DSN` is set.
- UI: iOS-style tokens, light/dark mode, large-title screens, grouped lists, translucent tab bar, safe areas.
- Tabs: **Gym** (placeholder until Phase 1) and **Settings** (weight unit, currency, week start, storage status, export, version).
- PWA: manifest, icons, service worker (offline app shell), update prompt.
- Deployment guide for Cloudflare Pages.

**Device checklist (POC "done" means all pass):**

1. Opens from the iPhone Home Screen full-screen.
2. Opens in airplane mode.
3. Settings persist after closing the app and restarting the phone.
4. Export produces a JSON file you can save to Files / iCloud Drive.
5. Installs on Windows from Edge or Chrome.

## 3. MVP — Gym Logger v1 (built 2026-11-28, awaiting real-world testing)

1. Exercise library: ~60 seeded barbell/machine/dumbbell exercises + custom exercises.
2. Start a workout; add exercises; add/edit/delete/reorder sets (weight × reps, reps only, time).
3. "Previous" values shown inline.
4. Mark sets complete; in-app rest timer (foreground only).
5. Finish → summary (duration, volume, sets, PRs).
6. History list and detail; edit/delete past workouts.
7. Exercise detail: history and PRs (heaviest, best estimated 1RM, best reps).
8. An in-progress workout survives closing the app.
9. kg/lb display.
10. Activity log events (`workout_completed`, `pr_set`).

**Not in the MVP:** templates, charts, body measurements, supersets UI, plate calculator, sync, notifications.

**Implementation notes (v1):**

- Built as specified, with one gap: individual sets can be deleted and marked as warm-ups but not reordered (exercises can be moved up/down). Add set reordering only if you miss it.
- Rest timer defaults to 90 s (adjustable ±15 s while running); it runs only while the app is open.
- Finishing discards unticked sets and empty exercises. PRs are computed from data, so they stay correct after editing past workouts; a first-ever session of an exercise sets no PRs.
- "Done" for the MVP still requires 2 weeks of real use on the iPhone.

## 4. Postponed features

| Feature                                   | When                  | Reason                                                  |
| ----------------------------------------- | --------------------- | ------------------------------------------------------- |
| Gym templates & programmes                | Phase 1b              | Not needed to log a workout                             |
| Charts / analytics                        | Phase 6               | Needs real data first                                   |
| Nutrition/macros, grocery budget          | Food v2               | Nice to have                                            |
| Barcode scanning, recipe import from URLs | Later                 | External data and APIs                                  |
| Cloud video storage                       | After Phase 8         | Cost and size                                           |
| Running Java code in exercises            | If ever               | Needs a sandbox service                                 |
| On-demand AI generation in the app        | After Phase 2         | Needs a server-held API key                             |
| Haptics, widgets, HealthKit, Siri, Watch  | Not possible as a PWA | Would require a native wrapper and a paid Apple account |
| Face ID lock                              | Dropped               | Not needed                                              |
| Sharing with others                       | Not planned           | —                                                       |
