# Developer Guide — Start Here

> Read this first. In about 20 minutes you'll know how the app is built, where everything lives and how a tap on the screen becomes data on the device.
>
> Next steps: **[Adding a feature](adding-a-feature.md)** (step-by-step recipe) · [User flows](user-flows.md) (what the user can do, screen by screen) · [Architecture decisions](decisions.md) (why things are the way they are).
>
> Diagrams are written in [Mermaid](https://mermaid.js.org/). They render automatically on GitHub; in VS Code install the "Markdown Preview Mermaid Support" extension.

## Contents

1. [What the app is](#1-what-the-app-is)
2. [Run it in 2 minutes](#2-run-it-in-2-minutes)
3. [The big picture](#3-the-big-picture)
4. [Folder map](#4-folder-map)
5. [The four layers and their rules](#5-the-four-layers-and-their-rules)
6. [What happens when the app starts](#6-what-happens-when-the-app-starts)
7. [How data flows: reads and writes](#7-how-data-flows-reads-and-writes)
8. [The data model](#8-the-data-model)
9. [Types and how they relate](#9-types-and-how-they-relate)
10. [The gym module, file by file](#10-the-gym-module-file-by-file)
11. [Routing](#11-routing)
12. [Styling and the design system](#12-styling-and-the-design-system)
13. [Cross-module connection: the activity log](#13-cross-module-connection-the-activity-log)
14. [Testing](#14-testing)
15. [Conventions cheat sheet](#15-conventions-cheat-sheet)
16. [Glossary](#16-glossary)
17. [Troubleshooting](#17-troubleshooting)

---

## 1. What the app is

**Personal OS** is a personal life-organiser for one person, built as a **Progressive Web App (PWA)**: a website that installs to the iPhone Home Screen (and as a desktop app on Windows) and works **fully offline**.

- **Built today:** the app shell, Settings and the **Gym** module (workout logging, history, personal records).
- **Planned:** Tasks, Food, Goals & Progress, Breakdance, Daily Learning (see [roadmap](04-roadmap.md)).

**Local-first** is the key idea: all data lives in the browser's database on the device (IndexedDB). There is no server yet, so there are no API calls to wait for.

## 2. Run it in 2 minutes

```powershell
npm install
npm run dev        # http://localhost:5173
npm run check      # what CI runs: typecheck + lint + tests + build
```

Open the browser's dev tools → **Application → IndexedDB → personal-os** to see the data live. More commands: [development.md](development.md).

## 3. The big picture

```mermaid
flowchart LR
    user(["You"])

    subgraph device["Your device: iPhone or Windows PC"]
        direction TB
        app["Personal OS app<br/>React + TypeScript"]
        sw["Service worker<br/>caches the app for offline use"]
        idb[("IndexedDB<br/>all your data")]
        ls[("localStorage<br/>rest timer only")]
        app <--> idb
        app <--> ls
        sw -. serves app files .-> app
    end

    host["Cloudflare Pages<br/>static hosting"]
    sentry["Sentry<br/>crash reports, optional"]
    future["Cloudflare Worker + D1<br/>sync and reminders, planned"]

    user -- taps --> app
    host -- first visit and updates --> sw
    app -. errors only, no personal data .-> sentry
    app -. Phase 2 and 3 .-> future

    classDef planned stroke-dasharray: 5 5,opacity:0.7
    class future planned
```

## 4. Folder map

```
PersonalOS/
├─ docs/                     ← you are here
├─ public/                   icons, _headers (security headers for hosting)
├─ src/
│  ├─ main.tsx               entry point: starts monitoring, renders <App/>
│  ├─ app/                   APP SHELL — router, tab bar layout, update banner
│  ├─ features/              FEATURE MODULES — one folder per area of life
│  │  ├─ gym/                  workouts, sets, exercises, records
│  │  │  ├─ index.tsx            public API: the gym's routes
│  │  │  ├─ screens/             one file per screen (route)
│  │  │  ├─ components/          pieces used by several gym screens
│  │  │  ├─ data/                database reads/writes + React hooks
│  │  │  ├─ domain/              pure logic: 1RM, volume, PRs, parsing
│  │  │  └─ hooks/               UI hooks (clock, rest timer)
│  │  └─ settings/
│  ├─ core/                  SHARED SERVICES — no UI, used by every feature
│  │  ├─ db/                   the Dexie database + record types
│  │  ├─ activity/             cross-module activity log
│  │  ├─ settings/             typed app settings
│  │  ├─ export/               JSON export
│  │  ├─ storage/              persistent-storage request
│  │  ├─ monitoring/           Sentry (crash reporting)
│  │  └─ lib/                  ids, dates, units, money, formatting
│  ├─ ui/                    DESIGN SYSTEM — theme + reusable components
│  └─ test/                  test helpers
└─ .github/workflows/ci.yml  CI
```

Each of `src/core`, `src/ui` and `src/features/gym` has its own short `README.md`.

## 5. The four layers and their rules

```mermaid
flowchart TB
    app["<b>app/</b><br/>router, tab bar, update banner"]
    gym["<b>features/gym</b>"]
    settings["<b>features/settings</b>"]
    future["features/tasks, food…<br/>(future)"]
    ui["<b>ui/</b><br/>theme, Screen, ListRow, Button…"]
    core["<b>core/</b><br/>db, settings, activity, export, lib"]
    dexie[("Dexie → IndexedDB")]

    app --> gym & settings & future
    gym --> ui & core
    settings --> ui & core
    future --> ui & core
    core --> dexie

    gym -. "only via public index.ts" .- settings

    classDef planned stroke-dasharray: 5 5,opacity:0.7
    class future planned
```

| Rule                                                                    | Why                                                    | Enforced by                    |
| ----------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------ |
| `app/` only wires screens together; no business logic                   | One place to see the whole app                         | Review                         |
| A feature imports another feature **only via its `index.ts`**           | Features can change internally without breaking others | ESLint `no-restricted-imports` |
| `ui/` never imports features, `core/db` or `app/`                       | The design system stays reusable and testable          | ESLint                         |
| `domain/` folders are pure TypeScript: no React, no database            | Logic is easy to unit-test and reason about            | ESLint                         |
| Screens never call Dexie directly; they use `data/` functions and hooks | One place per feature that knows the storage details   | Convention                     |

Inside a feature, dependencies flow one way:

```mermaid
flowchart LR
    screens["screens/"] --> components["components/"]
    screens --> hooksData["data/hooks.ts<br/>(live queries)"]
    components --> hooksData
    components --> writes["data/workouts.ts<br/>data/exercises.ts<br/>(writes)"]
    screens --> writes
    hooksData --> queries["data/queries.ts<br/>(reads)"]
    writes --> queries
    queries --> domain["domain/<br/>(pure logic)"]
    writes --> domain
    queries --> db[("core/db")]
    writes --> db
```

## 6. What happens when the app starts

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant M as main.tsx
    participant A as App.tsx
    participant R as Router
    participant G as GymLayout
    participant D as Dexie / IndexedDB

    B->>M: load index.html → main.tsx
    M->>M: initMonitoring() (Sentry, only if a DSN is set)
    M->>M: requestPersistentStorage()
    M->>A: render <App/>
    A->>A: ThemeProvider + GlobalStyle (dark theme)
    A->>A: UpdatePrompt registers the service worker
    A->>R: RouterProvider
    R->>R: "/" redirects to "/gym"
    R->>G: TabLayout → GymLayout
    G->>D: ensureSeedExercises() (adds built-in exercises if missing)
    D-->>D: first open: creates or upgrades tables (db.version blocks)
    R->>B: GymHomeScreen renders, live queries load data
```

The database opens lazily on first use. If the schema version in code is newer than the one on the device, Dexie upgrades it automatically (see [§8](#8-the-data-model)).

## 7. How data flows: reads and writes

There is no global state store. **The database is the state.** Screens subscribe to it with live queries and re-render whenever the data they read changes, including changes made by other components.

```mermaid
flowchart LR
    subgraph read["READ path"]
        direction LR
        S1["Screen"] --> H["hook<br/>useWorkoutDetail(id)"]
        H --> LQ["useLiveQuery<br/>(dexie-react-hooks)"]
        LQ --> Q["query function<br/>loadWorkoutDetail(db, id)"]
        Q --> T1[("Dexie tables")]
    end

    subgraph write["WRITE path"]
        direction LR
        E["User taps"] --> C["Component handler"]
        C --> W["data function<br/>toggleSetComplete(db, …)"]
        W --> T2[("Dexie tables")]
    end

    T2 -. "change notification" .-> LQ
```

**Example: ticking off a set**

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant SR as SetRow
    participant EC as ExerciseCard
    participant W as data/workouts.ts
    participant D as Dexie
    participant LQ as useLiveQuery
    participant LS as WorkoutLogScreen
    participant RT as useRestTimer
    participant RB as RestTimerBar

    U->>SR: taps ✓
    SR->>EC: onToggleComplete()
    EC->>W: toggleSetComplete(db, setId, trackingType, previousSet)
    W->>D: transaction: read set, fill empty values from previous, set completedAt
    alt set still has no values
        W-->>EC: false
        EC->>SR: needsValues → row shakes
    else saved
        W-->>EC: true
        D-->>LQ: tables changed
        LQ-->>LS: new WorkoutDetail
        LS->>SR: re-render: row turns green
        EC->>RT: onSetCompleted() → start(90 s)
        RT->>RT: save endsAt in localStorage
        RT-->>RB: subscribers notified → countdown appears
    end
```

**Example: finishing a workout**

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant LS as WorkoutLogScreen
    participant W as finishWorkout()
    participant Q as data/queries.ts
    participant DOM as domain/records.ts
    participant ACT as core/activity
    participant D as Dexie

    U->>LS: taps Finish
    LS->>LS: confirm("N unticked sets will be discarded")
    LS->>W: finishWorkout(db, workoutId)
    W->>D: soft-delete unticked sets and empty exercises
    W->>D: set workout.endedAt = now
    W->>Q: loadWorkoutDetail()
    W->>ACT: recordActivity(workout_completed, value = volume)
    W->>Q: findSessionRecords(detail)
    Q->>DOM: findNewRecords(earlierSets, sessionSets)
    DOM-->>Q: records beaten
    loop each record beaten
        W->>ACT: recordActivity(pr_set)
    end
    W-->>LS: done
    LS->>LS: navigate to /gym/workouts/:id (summary)
```

All of the above runs in **one database transaction**: either everything is saved or nothing is.

## 8. The data model

```mermaid
erDiagram
    WORKOUTS ||--o{ WORKOUT_EXERCISES : contains
    EXERCISES ||--o{ WORKOUT_EXERCISES : "is used in"
    WORKOUT_EXERCISES ||--o{ SETS : has
    WORKOUTS ||--o{ SETS : "workoutId (shortcut)"
    EXERCISES ||--o{ SETS : "exerciseId (shortcut)"

    EXERCISES {
        string id PK "seed-back-squat or UUIDv7"
        string name
        string trackingType "weight_reps, reps, time"
        string primaryMuscle
        string equipment
        number isCustom "0 built-in, 1 yours"
        number archivedAt "null if visible"
    }
    WORKOUTS {
        string id PK "UUIDv7"
        string name
        number startedAt "Unix ms"
        number endedAt "null while in progress"
        string localDate "YYYY-MM-DD"
    }
    WORKOUT_EXERCISES {
        string id PK
        string workoutId FK
        string exerciseId FK
        number position "display order"
    }
    SETS {
        string id PK
        string workoutExerciseId FK
        string workoutId FK
        string exerciseId FK
        number position
        string setType "warmup, working"
        number weightKg "always kg"
        number reps
        number durationS
        number completedAt "null if not done"
    }
    ACTIVITY_LOG {
        string id PK
        string module "gym, tasks…"
        string kind "workout_completed, pr_set…"
        string entityId
        number occurredAt
        string localDate
        number value
    }
    SETTINGS {
        string key PK "weightUnit, currency, weekStart"
        json value
    }
```

Every record except `SETTINGS` also has `createdAt`, `updatedAt` and `deletedAt` (see `BaseRecord` below). **Nothing is ever hard-deleted**: deleting sets `deletedAt`, and every query filters on `deletedAt === null`. This keeps future sync simple.

**Schema versions** live in [`src/core/db/db.ts`](../src/core/db/db.ts):

| Version | Added                                               |
| ------- | --------------------------------------------------- |
| 1       | `settings`, `activityLog`                           |
| 2       | `exercises`, `workouts`, `workoutExercises`, `sets` |

Full rationale and planned tables for other modules: [03-database-design.md](03-database-design.md).

## 9. Types and how they relate

```mermaid
classDiagram
    direction LR

    class PersonalOsDb {
        <<Dexie database>>
        +settings: Table
        +activityLog: Table
        +exercises: Table
        +workouts: Table
        +workoutExercises: Table
        +sets: Table
    }

    class BaseRecord {
        <<interface>>
        +id: string
        +createdAt: number
        +updatedAt: number
        +deletedAt: number or null
    }
    class ExerciseRecord {
        +name
        +trackingType
        +primaryMuscle
        +equipment
        +isCustom
        +archivedAt
    }
    class WorkoutRecord {
        +name
        +startedAt
        +endedAt
        +localDate
    }
    class WorkoutExerciseRecord {
        +workoutId
        +exerciseId
        +position
    }
    class WorkoutSetRecord {
        +workoutExerciseId
        +workoutId
        +exerciseId
        +setType
        +weightKg
        +reps
        +durationS
        +completedAt
    }
    class ActivityRecord {
        +module
        +kind
        +occurredAt
        +value
    }

    BaseRecord <|-- ExerciseRecord
    BaseRecord <|-- WorkoutRecord
    BaseRecord <|-- WorkoutExerciseRecord
    BaseRecord <|-- WorkoutSetRecord
    BaseRecord <|-- ActivityRecord

    PersonalOsDb ..> BaseRecord : stores records that extend

    class WorkoutDetail {
        <<view model, data/queries.ts>>
        +workout: WorkoutRecord
        +exercises: WorkoutExerciseDetail[]
    }
    class WorkoutExerciseDetail {
        +workoutExercise: WorkoutExerciseRecord
        +exercise: ExerciseRecord
        +sets: WorkoutSetRecord[]
    }
    WorkoutDetail *-- WorkoutExerciseDetail
    WorkoutExerciseDetail --> ExerciseRecord
    WorkoutExerciseDetail --> WorkoutSetRecord

    class SetLike {
        <<domain input>>
        +setType
        +weightKg
        +reps
        +durationS
        +completedAt
    }
    class PersonalRecords {
        <<domain output>>
        +heaviest?: RecordValue
        +oneRepMax?: RecordValue
        +reps?: RecordValue
        +duration?: RecordValue
    }
    WorkoutSetRecord ..|> SetLike : satisfies
    SetLike ..> PersonalRecords : computePersonalRecords()
```

- **Records** (`…Record`) are exactly what is stored in the database. Defined in `src/core/db/`.
- **View models** (`WorkoutDetail`, `WorkoutSummary`, `ExerciseSession`) are records joined together for a screen. Built in `features/gym/data/queries.ts`.
- **Domain types** (`SetLike`, `PersonalRecords`) are the minimal shapes the pure logic needs, so the logic doesn't depend on the database.

## 10. The gym module, file by file

### Which component renders which

```mermaid
flowchart TD
    GL["GymLayout<br/>(seeds exercises, shows RestTimerBar)"]
    GL --> GH["GymHomeScreen"]
    GL --> WL["WorkoutLogScreen"]
    GL --> WE["WorkoutEditScreen"]
    GL --> WD["WorkoutDetailScreen"]
    GL --> AE["AddExerciseScreen"]
    GL --> EL["ExerciseLibraryScreen"]
    GL --> ED["ExerciseDetailScreen"]
    GL --> EF["ExerciseFormScreen"]
    GL --> RT["RestTimerBar"]

    WL --> WEd["WorkoutEditor"]
    WE --> WEd
    WEd --> EC["ExerciseCard ×N"]
    EC --> SR["SetRow ×N"]
    SR --> NC["NumberCell (weight, reps)"]

    AE --> EXL["ExerciseList"]
    EL --> EXL
    WD --> SL["SetLine"]
    ED --> SL

    classDef screen fill:#2a2a3a,stroke:#8b8bff,color:#fff
    classDef comp fill:#1c1c25,stroke:#555,color:#ddd
    class GH,WL,WE,WD,AE,EL,ED,EF screen
    class WEd,EC,SR,NC,EXL,SL,RT comp
```

### Which data each screen uses

| Screen                  | Reads (hooks)                                             | Writes (data functions)                                                                                 |
| ----------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `GymHomeScreen`         | `useActiveWorkout`, `useWorkoutHistory`, `useExercises`   | `startWorkout`                                                                                          |
| `WorkoutLogScreen`      | `useWorkoutDetail`                                        | `finishWorkout`, `deleteWorkout`, `countUnfinishedSets`                                                 |
| `WorkoutEditScreen`     | `useWorkoutDetail`                                        | (via `WorkoutEditor`)                                                                                   |
| `WorkoutEditor`         | —                                                         | `renameWorkout`                                                                                         |
| `ExerciseCard`          | `usePreviousSets`                                         | `addSet`, `updateSet`, `deleteSet`, `toggleSetComplete`, `moveWorkoutExercise`, `removeWorkoutExercise` |
| `AddExerciseScreen`     | `useExercises`                                            | `addExerciseToWorkout`                                                                                  |
| `WorkoutDetailScreen`   | `useWorkoutDetail`, `useSessionRecords`                   | `deleteWorkout`                                                                                         |
| `ExerciseLibraryScreen` | `useExercises`                                            | —                                                                                                       |
| `ExerciseDetailScreen`  | `useExercise`, `useExerciseHistory`, `useExerciseRecords` | `archiveExercise`                                                                                       |
| `ExerciseFormScreen`    | `useExercise`                                             | `createExercise`, `updateExercise`, `addExerciseToWorkout`                                              |

### Where to find things

| I want to change…                       | Look in                                                             |
| --------------------------------------- | ------------------------------------------------------------------- |
| How 1RM / volume / PRs are calculated   | `features/gym/domain/sets.ts`, `records.ts`                         |
| What happens when a workout is finished | `features/gym/data/workouts.ts` → `finishWorkout`                   |
| The built-in exercise list              | `features/gym/data/seedExercises.ts`                                |
| How a set row looks or behaves          | `features/gym/components/SetRow.tsx`                                |
| The rest timer length or behaviour      | `features/gym/hooks/useRestTimer.ts`, `components/RestTimerBar.tsx` |
| How sets are described ("100 kg × 5")   | `features/gym/describe.ts`                                          |
| Muscle / equipment display names        | `features/gym/labels.ts`                                            |
| Gym routes                              | `features/gym/index.tsx`                                            |

## 11. Routing

```mermaid
flowchart LR
    root["/ (TabLayout + tab bar)"] --> idx["/ → redirect to /gym"]
    root --> gym["/gym (GymLayout)"]
    root --> set["/settings"]
    root --> any["* → redirect to /gym"]

    gym --> g0["/gym<br/>GymHomeScreen"]
    gym --> g1["/gym/workouts/:workoutId<br/>WorkoutDetailScreen"]
    gym --> g2["…/:workoutId/log<br/>WorkoutLogScreen"]
    gym --> g3["…/:workoutId/edit<br/>WorkoutEditScreen"]
    gym --> g4["…/:workoutId/add-exercise<br/>AddExerciseScreen"]
    gym --> g5["/gym/exercises<br/>ExerciseLibraryScreen"]
    gym --> g6["/gym/exercises/new<br/>ExerciseFormScreen"]
    gym --> g7["/gym/exercises/:exerciseId<br/>ExerciseDetailScreen"]
    gym --> g8["…/:exerciseId/edit<br/>ExerciseFormScreen"]
```

- The app-level router is [`src/app/router.tsx`](../src/app/router.tsx). Each feature exports its own route object (`gymRoutes`) from its `index.tsx`, and the app mounts it.
- Screens guard themselves: e.g. `WorkoutLogScreen` redirects to the summary if the workout is already finished, and to `/gym` if it doesn't exist.

## 12. Styling and the design system

```mermaid
flowchart LR
    theme["ui/theme.ts<br/>colours, fonts, spacing,<br/>radii, shadows, layout"]
    tp["ThemeProvider<br/>(App.tsx)"]
    gs["GlobalStyle<br/>(body, fonts, reset)"]
    prim["ui/ primitives<br/>Screen, ListSection, ListRow,<br/>Button, SegmentedControl,<br/>StatGrid, TabBar, Fields…"]
    feat["feature components<br/>styled.div with theme props"]

    theme --> tp
    tp --> gs
    tp --> prim
    tp --> feat
    prim --> feat
```

- **styled-components** with a typed theme. Inside a styled component, read tokens like this:

  ```ts
  const Card = styled.div`
    ${({ theme }) => css`
      background: ${theme.colors.surface};
      border-radius: ${theme.radii.lg};
      padding: ${theme.space[4]};
    `}
  `;
  ```

- **Styling props start with `$`** (transient props), e.g. `<Row $completed={done}>`, so they never reach the HTML.
- **Dark theme only.** Never hard-code a colour in a component; add it to `theme.ts`.
- **Reuse before you build:** most screens are just `Screen` + `ListSection` + `ListRow` + `StatGrid`.
- **Exported styled pieces go in a `.ts` / `.styles.ts` file** (e.g. `IconBadge.ts`, `shared.styles.ts`). `.tsx` files export only React components, or React Fast Refresh (instant reload) stops working.
- **iOS details:** respect the safe areas (`theme.layout.safeTop` etc.), keep inputs at 16px or more (otherwise iOS zooms in), and use `bottomInset` so content isn't hidden behind the floating tab bar.

## 13. Cross-module connection: the activity log

Modules never read each other's tables. When something worth remembering happens, a module **records an activity**. Future modules (Goals, Home) read the log.

```mermaid
flowchart LR
    gym["Gym<br/>finishWorkout()"] -- "workout_completed<br/>pr_set" --> ra["core/activity<br/>recordActivity()"]
    tasks["Tasks (future)"] -. "task_completed" .-> ra
    learn["Learning (future)"] -. "topic_completed" .-> ra
    ra --> log[("activityLog table")]
    log -. reads .-> goals["Goals & Progress (future)"]
    log -. reads .-> home["Home screen (future)"]

    classDef planned stroke-dasharray: 5 5,opacity:0.7
    class tasks,learn,goals,home planned
```

`kind` must be `snake_case` (validated). Use `value` for the headline number (e.g. volume in kg) and `metadata` for extra detail.

## 14. Testing

| What                                         | Where                                                 | How                                                                                  |
| -------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Pure logic (dates, units, 1RM, PRs, parsing) | `*.test.ts` next to the code                          | Plain Vitest, no setup                                                               |
| Data functions and queries                   | `features/gym/data/data.test.ts`, `core/core.test.ts` | Real Dexie on `fake-indexeddb`; each test gets a fresh database via `createTestDb()` |
| Database upgrades                            | `data.test.ts` → "database upgrade"                   | Create an old-version database, open it with the current schema, check data survived |
| Components                                   | `ui/SegmentedControl.test.tsx`                        | Testing Library + `renderWithTheme()`                                                |
| Whole app                                    | Manual, in the browser at phone size                  | Checklist in [deployment.md](deployment.md)                                          |

```powershell
npm run test         # once
npm run test:watch   # re-runs on save
```

Rule of thumb: **new logic → a domain test; new data function → a data test; new schema version → an upgrade test.**

## 15. Conventions cheat sheet

| Topic              | Convention                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| IDs                | `newId()` (UUIDv7) for everything; built-in seed data uses stable readable ids (`seed-back-squat`) |
| New records        | Spread `newRecordBase()` to get `id`, `createdAt`, `updatedAt`, `deletedAt: null`                  |
| Deleting           | Never `table.delete()`; set `deletedAt` and `updatedAt`                                            |
| Time               | Moments: Unix ms (`Date.now()`). Calendar days: `'YYYY-MM-DD'` via `toLocalDate()`                 |
| Weights            | Stored in kg; convert with `fromKg` / `toKg` for display and input                                 |
| Money              | Integer pence (`toMinorUnits`, `formatMoney`)                                                      |
| Settings           | Add a field to `core/settings/schema.ts` with `.catch(default)`; no migration needed               |
| Errors             | Wrap async UI actions and pass failures to `reportError(error)`                                    |
| Confirmations      | `window.confirm(...)` (shows the native iOS alert)                                                 |
| Booleans in the DB | `0 / 1` numbers if they need indexing (IndexedDB can't index booleans)                             |
| File names         | Components `PascalCase.tsx`; everything else `camelCase.ts`; styles `*.styles.ts`                  |
| Imports            | Use the `@/` alias for `src/`; relative imports only within a feature                              |
| Formatting         | Prettier (`npm run format`), single quotes, 100-char lines                                         |

## 16. Glossary

| Term                      | Meaning                                                                          |
| ------------------------- | -------------------------------------------------------------------------------- |
| **PWA**                   | Progressive Web App: a website that installs like an app and works offline       |
| **Service worker**        | Background script that caches the app's files so it opens without internet       |
| **IndexedDB**             | The browser's built-in database; where all data lives                            |
| **Dexie**                 | Library that makes IndexedDB pleasant (tables, queries, versions)                |
| **Live query**            | `useLiveQuery`: a React hook that re-runs a query when its data changes          |
| **Soft delete**           | Marking a record deleted (`deletedAt`) instead of removing it                    |
| **Seed data**             | Built-in records the app creates itself (the exercise library)                   |
| **Working set / warm-up** | Warm-ups don't count towards volume or records                                   |
| **Volume**                | Sum of weight × reps over completed working sets                                 |
| **1RM**                   | One-rep max; estimated with the Epley formula `w × (1 + reps/30)`, up to 12 reps |
| **PR**                    | Personal record: heaviest weight, best estimated 1RM, most reps or longest hold  |
| **Activity log**          | Shared table of events that connects modules                                     |
| **Transient prop**        | A styled-components prop starting with `$`, used for styling only                |

## 17. Troubleshooting

| Problem                                                                  | Fix                                                                                                                                                                                             |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I changed code but the installed app/preview shows the old version       | The service worker serves the cached build. Use `npm run dev` (no service worker), or in dev tools → Application → Service workers → _Unregister_, then reload                                  |
| "VersionError" or a missing table after editing `db.ts`                  | You edited an existing `version()` block. Never do that: add a new version instead. To reset locally, dev tools → Application → IndexedDB → delete `personal-os` (this deletes your local data) |
| Lint error "Fast refresh only works when a file only exports components" | Move exported styled components or helper functions into a `.ts` file                                                                                                                           |
| Lint error about restricted imports                                      | You imported another feature's internals or broke a layer rule; see [§5](#5-the-four-layers-and-their-rules)                                                                                    |
| Styles look unthemed in a test                                           | Render with `renderWithTheme()` from `src/test/render.tsx`                                                                                                                                      |
| A number input jumps while typing                                        | Use the `NumberCell` pattern in `SetRow.tsx`: it keeps a local draft while focused                                                                                                              |
