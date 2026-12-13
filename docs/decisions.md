# Decision Log

Lightweight architecture decision records. Status: `Proposed` → `Accepted` / `Rejected` / `Superseded by #n`.

| #   | Decision                                                                                                                     | Status                                            | Date       |
| --- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------- |
| 1   | React Native + Expo + TypeScript + Expo Router                                                                               | Superseded by #15                                 | 2026-11-28 |
| 2   | Local-first: on-device database is the source of truth                                                                       | Accepted                                          | 2026-11-28 |
| 3   | Drizzle ORM over expo-sqlite                                                                                                 | Superseded by #16                                 | 2026-11-28 |
| 4   | Local-only MVP; backend later                                                                                                | Accepted (backend = Cloudflare, see #17)          | 2026-11-28 |
| 5   | Sync-ready records: UUIDv7 ids, timestamps, soft deletes                                                                     | Accepted                                          | 2026-11-28 |
| 6   | Feature-module architecture with lint-enforced import boundaries                                                             | Accepted                                          | 2026-11-28 |
| 7   | Cross-module integration through a shared activity log and per-module metric APIs                                            | Accepted                                          | 2026-11-28 |
| 8   | Own design system with typed tokens; no UI kit                                                                               | Accepted (styling: see #19)                       | 2026-11-28 |
| 9   | Zustand for UI state only                                                                                                    | Amended: only if React state becomes insufficient | 2026-11-28 |
| 10  | MVP = Foundations + Gym Logger v1                                                                                            | Accepted                                          | 2026-11-28 |
| 11  | No paid Apple account: Expo Go / free provisioning                                                                           | Superseded by #15                                 | 2026-11-28 |
| 12  | Public GitHub repository; no secrets or personal data committed                                                              | Accepted                                          | 2026-11-28 |
| 13  | Sentry for crash reporting, PII scrubbed, DSN-gated                                                                          | Accepted                                          | 2026-11-28 |
| 14  | AI learning content generated ahead of time into content packs                                                               | Proposed                                          | 2026-11-28 |
| 15  | **PWA**: Vite + React + TypeScript, installed to the Home Screen; also usable on Windows                                     | Accepted                                          | 2026-11-28 |
| 16  | **Dexie (IndexedDB)** as the local database                                                                                  | Accepted                                          | 2026-11-28 |
| 17  | **Cloudflare** (Pages for hosting; Worker + D1 + Cron for push & sync, free tier)                                            | Accepted                                          | 2026-11-28 |
| 18  | Sync moves to Phase 2 (right after the MVP), before reminders                                                                | Accepted                                          | 2026-11-28 |
| 19  | **styled-components** with a typed theme (`src/ui/theme.ts`) instead of CSS Modules                                          | Accepted                                          | 2026-11-28 |
| 20  | **Dark theme only**; light/dark setting removed                                                                              | Superseded by #26                                 | 2026-11-28 |
| 21  | **Food v1 (meal prep)**: recipes, weekly plan (lunch & dinner × main & dessert), shopping list computed from the plan        | Accepted                                          | 2026-11-28 |
| 22  | **Breakdance v1**: skill tree (levels 0–5, unlock at 3), practice log, device-only videos with side-by-side compare          | Accepted                                          | 2026-11-29 |
| 23  | **Daily Learning v1**: 30 bundled Java lessons (experienced level), 3-question quizzes, Leitner spaced review, streak        | Accepted                                          | 2026-11-29 |
| 24  | **Route-level code splitting**: each feature is a lazily loaded chunk; the main bundle is the app shell                      | Accepted                                          | 2026-11-29 |
| 25  | **Home screen**: today's summary card per module; Home replaces the Settings tab (gear button); Goals stays separate         | Accepted                                          | 2026-11-29 |
| 26  | **Cozy restyle**: light (cream/sage) + dark themes, per-device choice; pixel-art scenes; monospace headings; sidebar ≥ 900px | Accepted                                          | 2026-12-13 |
| 27  | **Hosting via Cloudflare Workers static assets**, with `wrangler.jsonc` in the repo                                          | Accepted                                          | 2026-12-13 |
| 28  | **Daily learning reminder** via web push from the app's own Worker (cron + D1), protected by a reminder key                  | Accepted                                          | 2026-12-13 |
| 29  | **Import data**: merge an export back in, the newer edit wins, nothing deleted                                               | Accepted                                          | 2026-12-13 |

---

### 15. PWA instead of a native app

**Context:** you want the app on your iPhone indefinitely and for free. A native app signed with a free Apple ID expires every 7 days, and SideStore-style refreshing is unofficial and fragile. The notifications needed (daily learning, grocery reminder, streak protection) are all coarse scheduled reminders, which a server can send as web push.
**Decision:** build a PWA with Vite + React + TypeScript, hosted on Cloudflare Pages and installed to the Home Screen. It also installs as a desktop app on Windows.
**Consequences:** a slightly less native feel (no haptics, imitated native navigation). Reminders need a small server. Data safety relies on export, then sync. A native wrapper (Capacitor) stays possible later.

### 16. Dexie

**Context:** need a reliable on-device database in iOS Safari with reactive queries and migrations.
**Decision:** Dexie over IndexedDB, with `useLiveQuery` for reactive UI and versioned schemas.
**Alternatives:** SQLite compiled to WebAssembly (keeps SQL, but needs the Origin Private File System and workers, is more complex and less proven on iOS), raw IndexedDB (verbose).

### 17. Cloudflare

**Decision:** Pages for the app; one Worker with Cron Triggers for web push; D1 for sync data. All within the free tier for one user. Secrets are kept only as Worker secrets.

### 18. Sync earlier

**Context:** you want to use the app on your PC too, and sync also fixes the PWA data-safety weakness.
**Decision:** Phase 2 = login + sync; Phase 3 = reminders (reusing the same Worker).

### 19. styled-components

**Context:** you asked for styled-components.
**Decision:** all styling uses styled-components v6 with a typed `DefaultTheme` (`src/ui/theme.ts`) and `createGlobalStyle`. Transient props (`$name`) keep styling props off the DOM. Exported styled pieces live in `.styles.ts` / `.ts` files so React Fast Refresh keeps working.
**Consequences:** styles are injected at runtime, so the Content Security Policy allows `style-src 'unsafe-inline'` (scripts stay locked to `'self'`). Adds about 13 KB gzipped.

### 20. Dark theme only

**Decision:** one carefully designed dark palette (near-black background, raised surfaces, indigo accent, orange-to-pink gym gradient), with the iOS status bar set to `black-translucent`. The Appearance setting was removed; a light theme could return later as a second theme object.

### 21. Food v1 (meal prep)

**Context:** you asked to start the meal-prep part next, ahead of its original Phase 5 slot. Agreed scope: recipes, a weekly plan and a generated shopping list; ingredients as amount + unit + item; lunch and dinner each with a main and a dessert; 1 serving by default. Freezer stock, budget and macros come later.

**Decisions:**

- **Structured ingredients** with a shared `ingredients` table, so the list adds amounts across recipes and scales by servings. Amounts add up per unit family (mass, volume, spoons, counts).
- **The shopping list is computed, not stored**: it always matches the plan and needs no "regenerate" button. Only ticks (per week and ingredient) and hand-added items are saved.
- **Supermarket sections are guessed from the name** (a keyword table in `domain/aisles.ts`), so nobody picks a section per ingredient. Not editable in v1.
- **Plan several days at once** in the meal picker: the core meal-prep action (cook once, eat Monday to Friday).
- **"Name, note" in one field** ("Chicken breast, diced") keeps the form short while letting different preparations combine on the list.
- Shared number parsing moved from the gym module to `core/lib/numbers.ts`.

### 22. Breakdance v1

**Context:** you asked for the breakdance section with a progress tree, ahead of its Phase 8 slot. Agreed scope: the tree, a practice log and videos; branches shown as lists; a 0–5 level scale; a move unlocks once its prerequisites reach level 3.

**Decisions:**

- **Starter tree of 34 moves** in five branches (toprock, go-downs, footwork, freezes, power), fully editable. Starter moves have fixed ids, so the tree can be topped up after an update without bringing back moves you removed.
- **Prerequisites are a list on each move** (not a join table) and may point at other branches. Loops are refused. Within a branch they decide the order and indentation of the tree.
- **Locked means "not yet", not "blocked"**: locked moves can still be opened, rated and practised.
- **"Practise next"** suggests unlocked moves below Clean, the ones you've started first.
- **Level changes are stored** (`danceLevelChanges`) and logged to the activity log, for progress over time and future Goals.
- **Logging practice can raise levels** in the same form, since that's when you know you've improved.
- **Videos are stored on the phone** as Blobs in a separate `mediaFiles` table, with a JPEG thumbnail made on the device. Lists only load thumbnails. Clips over 300 MB are refused. `mediaFiles` is left out of the JSON export (too big). Cloud video storage stays postponed.
- **Deleting a clip empties its stored file immediately** (records are still soft-deleted). This is the one exception to "nothing is hard-deleted", because video files are large and device-only.
- **Compare = two clips stacked**, played together with a start point each; slow motion at ¼× and ½×, frame steps. Overlay and synced annotations are left for later.

### 23. Daily Learning v1

**Context:** you asked to start Daily Learning for software engineering / Java. Agreed scope: a starter pack written now (no API key), experienced level, Java language topics, and a daily session of lesson + quiz + spaced review.

**Decisions:**

- **Lessons are bundled code, not database rows.** The 30 lessons live in `src/features/learning/content/java`; only progress is stored (Dexie v5). Content updates can never overwrite progress. Progress uses permanent string ids.
- **The starter pack was written by Claude in this session**, which still counts as AI-generated content per decision Q9, without needing an API key or a generator script. A script using your own key (architecture §9) can add packs later.
- **All questions are multiple choice**, in three styles: plain question, predict the output, spot the bug. No code is run (a Java sandbox stays out of scope). Options are shuffled per question with a fixed seed.
- **Leitner boxes (1–5; 1, 3, 7, 14, 30 days)** for spaced review instead of SM-2: simple, predictable, and good enough for a few hundred questions.
- **Today's lesson** is the next unfinished one in order; lessons can also be opened early. The streak counts days with at least one finished lesson.
- **The lessons are a separate code chunk** loaded on demand, so the main bundle doesn't grow; the service worker still precaches it.
- Every lesson and question is checked by `content.test.ts` (ids, answers, options, code fences).

### 24. Route-level code splitting

**Context:** with four feature modules the main bundle reached ~708 KB, past the 700 KB warning limit, which was set with a note to split by route once it grew past it.

**Decisions:**

- Each feature re-exports its screens from `screens/index.ts`; its routes use React Router `lazy` through `lazyScreens()` (`core/lib/lazyRoute.ts`), so one dynamic import makes one chunk per feature.
- The main bundle is now the app shell only: ~383 KB (~122 KB gzipped). Feature chunks are 20–65 KB each.
- The service worker still precaches every chunk, so the app stays fully offline after install; the split only shrinks what the first load parses.
- `HydrateFallback` on the root route shows a blank dark screen while the first chunk loads (no spinner: it would only flash).
- The warning limit drops to 500 KB, so a large dependency slipping into the shell is noticed.

### 25. Home screen

**Context:** you asked for a home page. Agreed scope: a "today" summary per module with no new data, Home replacing the Settings tab, and Goals (the other half of Phase 6) left for later.

**Decisions:**

- **`/` is Home** instead of a redirect to Gym. Tabs: Home, Gym, Food, Dance, Learn. Settings opens from a gear button on Home and its back button returns there. The tab bar stays at five, so a sixth module will need a decision (Home as the hub for less-used modules, or a "More" tab).
- **Each module writes its own card.** A module's `today.ts` exports a pure `summarise…Today()` and a `use…Today()` live hook returning a `TodaySummary` (`core/lib/today.ts`). Home only lays out the cards, so wording and logic stay with the module that owns the data.
- **`@/features/<name>/today` is a second public entry**, allowed by the lint boundary rule. Exporting the hook from the module index would pull module data code into the app shell, because the router imports every index (measured: 383 KB → 521 KB). Through the separate entry it only lands in the Home chunk.
- **No new tables and no schema change.** Seeding still happens in the module layouts; the dance card handles a tree that hasn't been opened yet.

### 26. Cozy restyle: light + dark, pixel art, sidebar

**Context:** you shared a reference design (a calm cream-and-sage dashboard with pixel-art pines and a small animal, typewriter headings, soft cards and a left sidebar) and asked for the app to look similar. Agreed scope: light and dark themes with a user choice, original pixel-art SVGs, a sidebar on wide screens with tabs kept on phones, and monospace for headings and labels only.

**Decisions:**

- **Two palettes, one shape.** `ui/theme.ts` has `lightTheme` (cream background, off-white cards, sage accent, muted module colours) and `darkTheme` (the previous palette). Components read tokens only, so they work in both. New tokens: `sidebar`, `codeBg`/`codeText`, `onGradient`, `art` (pixel-art colours) and `font.display`.
- **Appearance is per device, in localStorage** (`core/lib/appearance.ts`), not in the settings table. It has to be known before the first paint (no flash), a dark phone and a light PC are both reasonable, and reading it in the shell would otherwise pull the database into the main bundle (measured: 384 KB → 556 KB). Options: Auto (follows the device, the default), Light, Dark. It isn't part of the JSON export.
- **Original pixel art, drawn in code** (`ui/art`): sprites are character grids (pine, a rabbit mascot in a scarf, a flower) recoloured from `theme.art`, so the same scene is daytime in light and a starry night in dark. The scene widens rather than zooms on large screens. No image files, nothing copied from the reference.
- **Monospace (`font.display`) for titles, section headers, card headers, numbers and navigation labels**; body text keeps the system font for readability.
- **Sidebar from 900 px** (Phase 9 item brought forward): navigation including Settings, the mascot and a small scene; the tab bar hides. Layout differences live in CSS variables (`--sidebar-width`, `--bottom-inset`), so fixed bars (rest timer, update banner) and `bottomInset` adapt without JavaScript. Home's cards form a two-column grid there.
- **After testing on the iPhone (same day):** the tab bar was briefly docked full-width, then went back to a floating pill (your preference) that now dips into the home-indicator zone and hovers just above the indicator line, instead of 12px above the whole zone; top-level screens no longer show a compact title bar when scrolled: the large title scrolls away and only a thin frosted strip stays behind the status bar; side margins, card padding and line height were loosened.
- **App icon (same day):** the purple ring logo is replaced by a pixel-art night scene in the dark palette: the rabbit between two pines under the moon. It is drawn by `scripts/generate-logo.ts` from the app's own sprites, so the icon and the in-app art stay identical. The night version was your choice over a cream one: iOS doesn't switch a web app's icon with the theme.
- **Known limit, to check on the iPhone:** the status bar style stays `black-translucent` (white text). In the light theme the clock and battery may be hard to read on the cream background; iOS reads this setting once at launch, so it can't follow the theme.

### 27. Hosting: Cloudflare Workers static assets

**Context:** Cloudflare's dashboard now creates new projects as Workers rather than Pages. Production deploys of `main` worked, but every pull-request branch build failed (the "Workers Builds" check), because the branch command (`wrangler preview`) needs a config file with a `previews` block, while the production command works the settings out by itself.

**Decision:** keep the Worker project and commit a `wrangler.jsonc`: no Worker code, `assets.directory` = `./dist`, `not_found_handling` = `single-page-application` (deep links serve `index.html`), and an empty `previews` block. Both commands read it, so production and previews are built the same way, and the setup lives in the repo instead of only in the dashboard. `public/_headers` still applies. See [deployment.md](deployment.md).

### 28. Daily learning reminder (web push)

**Context:** you asked for a daily notification to do the code lesson, repeated through the day until it's done. A Home Screen app on iPhone can't schedule its own notifications, so a server must send them as web push (decision #17). Phase 2 (accounts) isn't built yet.

**Decision:**

- **Schedule:** 9am, then every 2 hours until 9pm, UK time, until a lesson is finished that day. Fixed in code (`worker/schedule.ts`), with an on/off switch in Settings. Learning only for now; the grocery and streak reminders come later on the same setup.
- **Server:** the existing `personal-os` Worker serves the app's files and also answers `/api/*`, plus an hourly cron that decides in UK time whether a reminder is due. Running it as one Worker on the same origin means no CORS and no second project.
- **Storage:** D1 holds only the push subscriptions and the dates a lesson was done. Tables are created on first use.
- **Web Push code:** written on WebCrypto (VAPID + `aes128gcm`), with no library, about 200 lines. Tests decrypt it the way a browser would.
- **Access:** a random **reminder key**, a Worker secret that is pasted once into the app, guards the API until accounts exist. It's kept in `localStorage`, out of the database and exports.
- **Reporting "done":** the app reports right after a lesson, and again on launch or return to the foreground in case it was offline, once a day.

**Consequences:** the first server code (`worker/`, with its own tsconfig and tests). It needs one-time setup in Cloudflare (a D1 database and two secrets; see [reminders.md](reminders.md)). Notifications only work in the installed iPhone app (iOS 16.4+). If the phone stays offline after a lesson, reminders continue until it reconnects.

### 29. Import data (merge)

**Context:** iOS keeps a web app's Home Screen icon from the day it was added, so getting the new icon means deleting and re-adding the app. That also deletes its data. Export existed, but there was no way back in. It's also the only recovery path until sync (phase 2).

**Decision:**

- **What it does:** Settings → Data → **Import data** reads a file made by Export data and **merges** it.
  - Records are matched by primary key; the more recently edited copy (`updatedAt`) wins.
  - A local record never edited since it was created gives way to the file. Otherwise a fresh install's starter exercises and dance moves, re-created "just now", would beat your edited copies.
  - Nothing is deleted. Soft deletes (`deletedAt`) travel like any other edit.
  - It runs in one transaction (all or nothing), asks for confirmation first with the record count and export date, and running it twice changes nothing.
- **Checks:** files from a newer app or schema version are refused. Older ones are accepted, because every schema version so far only added tables.
- **Videos:** practice video files (`mediaFiles`) aren't in exports or imports. Their entries come back, and the video screen says the file isn't on this phone.

**Consequences:** a reinstall is now safe: export → delete the app → add it again → import. If a future schema version reshapes records with `upgrade()`, import must apply the same change to older files (noted in `core/export/importData.ts`).

### 2, 5–7, 10, 12, 13

See [02-architecture.md](02-architecture.md) and [04-roadmap.md](04-roadmap.md).
