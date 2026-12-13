# 02 — Architecture & Technology Stack

> Status: **Accepted (PWA approach)** · Last updated: 2026-11-28
>
> The original Expo / React Native proposal was replaced by a PWA on 2026-11-28 (see [decisions.md](decisions.md) #15). Reason: a native iOS app can't stay on an iPhone indefinitely for free, but a home-screen web app can.

## 1. Summary

| Area              | Choice                                                                                                        | Why                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| App type          | **Progressive Web App** installed to the iPhone Home Screen (and as a desktop app on Windows via Edge/Chrome) | Free, permanent, official; instant updates; works on PC too               |
| Language          | **TypeScript** (`strict`)                                                                                     | Type safety across the whole codebase                                     |
| UI framework      | **React**                                                                                                     | Mature ecosystem, component model, your preferred direction               |
| Build tool        | **Vite**                                                                                                      | Fast dev server, simple config, first-class TypeScript                    |
| Routing           | **React Router** (library mode)                                                                               | Standard, small, nested layouts for tabs                                  |
| Local database    | **Dexie** (IndexedDB) + `dexie-react-hooks` live queries                                                      | Proven on iOS Safari, reactive queries, versioned schema migrations       |
| Validation        | **Zod**                                                                                                       | Validate settings, imports and (later) sync payloads                      |
| UI state          | React state/context; **Zustand only if needed**                                                               | Avoid dependencies until they earn their place                            |
| Styling           | **styled-components** with a typed theme (`src/ui/theme.ts`), light + dark                                    | Requested; one source of design tokens, typed, co-located with components |
| Offline / install | **vite-plugin-pwa** (Workbox service worker + web manifest)                                                   | Precaches the app shell so it opens with no signal                        |
| Testing           | **Vitest** + Testing Library + `fake-indexeddb`                                                               | Same config as Vite; DB code testable in Node                             |
| Lint/format       | ESLint (typescript-eslint, react-hooks, import boundaries) + Prettier                                         | Consistency, enforced module boundaries                                   |
| Crash reporting   | **Sentry** (`@sentry/react`), enabled only when a DSN is configured                                           | Agreed; PII scrubbing                                                     |
| Hosting           | **Cloudflare Pages** (free)                                                                                   | Static hosting with HTTPS, deploys from GitHub                            |
| Backend (later)   | **Cloudflare Worker + D1 + Cron Triggers** (free tier)                                                        | Reminders (web push) and sync, one small service                          |
| CI                | GitHub Actions: typecheck → lint → test → build                                                               | Every push / PR                                                           |

## 2. How the app reaches your devices

```
GitHub (public repo) ──push──▶ Cloudflare Pages ──HTTPS──▶ iPhone Safari → "Add to Home Screen"
                                                    └────▶ Windows Edge/Chrome → "Install app"
```

- **No App Store, no Apple fee, no expiry.** Updates go live on the next app launch.
- The service worker caches the app, so it **opens and works offline** after the first visit.
- Each device has its **own local database** until sync is built (Phase 2). Until then the iPhone is the primary device and the PC is mainly for development.

## 3. iOS PWA capabilities & limits (design constraints)

| Works                                                     | Doesn't work / limits                                          |
| --------------------------------------------------------- | -------------------------------------------------------------- |
| Full-screen home-screen app, offline, IndexedDB storage   | Scheduling local notifications (all reminders need the server) |
| Web push notifications (iOS 16.4+, home-screen apps only) | Background execution                                           |
| Badge count, screen wake lock, camera, video              | Haptics (no Vibration API)                                     |
| Persistent-storage request (Safari decides)               | Widgets, HealthKit, Siri, Apple Watch, Live Activities         |
| Web Share API (share sheet → Save to Files)               | Native tab bar / swipe-back (imitated in CSS/JS)               |

**Data safety:** iOS can clear web app storage under storage pressure. Mitigations:

1. Request persistent storage on launch and show its status in Settings.
2. One-tap **JSON export** (share sheet → iCloud Drive) from the MVP.
3. **Sync to the server (Phase 2)** becomes the real backup.

## 4. Architecture overview

```
┌──────────────────────────────────────────────────────────────┐
│ src/app/     routing, tab layout, providers                   │
├──────────────────────────────────────────────────────────────┤
│ src/features/  gym · settings · (tasks · food · goals ·       │
│                breakdance · learning later)                   │
│   each: screens · components · domain · data · index.ts       │
├──────────────────────────────────────────────────────────────┤
│ src/ui/      design tokens + primitives (no business logic)   │
├──────────────────────────────────────────────────────────────┤
│ src/core/    db (Dexie) · activity log · settings · export ·  │
│              storage persistence · monitoring · lib            │
├──────────────────────────────────────────────────────────────┤
│ IndexedDB (on device, source of truth)  ⇄  Cloudflare (later) │
└──────────────────────────────────────────────────────────────┘
```

### Layering rules (enforced by ESLint `no-restricted-imports`)

1. `src/app/` composes screens from features; no business logic.
2. A feature may import from `ui/` and `core/`, and **only from another feature's public `index.ts`** (never deep imports). The one exception is `@/features/<name>/today`, the summary hook used by Home (decision #25).
3. `ui/` must not import `features/` or `core/db`.
4. `domain/` folders are pure TypeScript (no React, no Dexie) and carry most unit tests.
5. Screens never touch Dexie tables directly; they go through the feature's `data/` repository functions or hooks.

### Folder structure

```
PersonalOS/
├─ public/                 # icons, static assets
├─ src/
│  ├─ app/                 # App.tsx, router.tsx, TabLayout
│  ├─ core/
│  │  ├─ db/               # Dexie database, schema versions, record types
│  │  ├─ activity/         # cross-module activity log
│  │  ├─ settings/         # typed settings (Zod) + hooks
│  │  ├─ export/           # JSON export
│  │  ├─ storage/          # persistent-storage request & estimate
│  │  ├─ monitoring/       # Sentry init (DSN-gated)
│  │  └─ lib/              # ids, dates, units, money
│  ├─ ui/                  # theme.ts (tokens), GlobalStyle, primitives
│  └─ features/
│     ├─ gym/
│     └─ settings/
├─ docs/
└─ .github/workflows/
```

## 5. Data & offline strategy

- **Local-first:** IndexedDB (via Dexie) is the source of truth; the UI never waits for the network.
- **Sync-ready records** (unchanged from the database design): UUIDv7 ids generated on the device, `createdAt`/`updatedAt` (Unix ms), soft deletes via `deletedAt`.
- **Schema migrations:** Dexie `db.version(n).stores(...).upgrade(...)`. Each version is kept forever in code; upgrades are tested.
- **Reactive UI:** `useLiveQuery` re-renders when the underlying data changes.
- **Sync (Phase 2):** a Cloudflare Worker + D1 database; push changed records since the last sync, last-write-wins per record. Login and access control are decided in that phase (including whether to encrypt on the device).

## 6. Notifications (Phase 2+)

All reminders are sent by a Cloudflare Worker on a cron schedule via Web Push (VAPID). The server stores only the push subscription, reminder times and "last opened" date.

| Reminder          | Logic                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| Daily learning    | Daily at a chosen time                                                                            |
| Grocery shopping  | Weekly at a chosen day/time                                                                       |
| Streak protection | The app reports "opened today" on launch; at a chosen evening time, push only if not opened today |

## 7. UI & iOS polish

- System font stack (`-apple-system` → SF Pro on iPhone), light and dark palettes from `src/ui/theme.ts` (chosen per device), monospace display font for titles, pixel-art scenes, a frosted tab bar docked to the bottom on phones and a sidebar on wide screens.
- Large-title screens, grouped inset lists, translucent bottom tab bar with `backdrop-filter`, safe-area insets (`env(safe-area-inset-*)`), `100dvh` layouts.
- No text-selection/tap-highlight artefacts, no rubber-band scrolling of the whole page, 16px+ inputs (prevents iOS zoom).
- Responsive: bottom tab bar on phones, sidebar on wide screens (later).
- Icons: small hand-written SVG set (no icon library until needed).

## 8. Security & privacy

- Data stays on the device until sync is built; HTTPS-only hosting.
- No analytics/trackers. Sentry only when `VITE_SENTRY_DSN` is set; `sendDefaultPii: false`, no session replay, breadcrumbs scrubbed.
- **Public repo hygiene:** `.env*` ignored, GitHub secret scanning + push protection, generic seed data, exports never committed.
- Content Security Policy via Cloudflare Pages `_headers` (strict `default-src 'self'`).
- Server secrets (VAPID private key, etc.) only as Worker secrets.

## 9. AI-generated learning content (Phase 7)

> **Built (v1):** a 30-lesson Java pack written by Claude in a development session and committed in `src/features/learning/content/java` (decision 23). The generator script below is still the plan for adding more packs.

Generated **ahead of time on your computer** by a script (`tools/learning-content/`) using your own API key from a local `.env`, validated with Zod, skimmed by you, committed as versioned content packs and bundled with the app. No API key ever ships in the app.

## 10. Quality & tooling

- TypeScript strict, ESLint, Prettier.
- Vitest unit tests for `core/lib`, `core/db`, `domain/`; Testing Library for key components.
- CI on every push: `npm run typecheck`, `lint`, `test`, `build`.
- Manual device checklist per release (install, offline launch, data survives restart).
