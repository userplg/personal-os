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
11. [The food module](#11-the-food-module)
12. [The breakdance module](#12-the-breakdance-module)
13. [The learning module](#13-the-learning-module)
14. [The Home screen](#14-the-home-screen)
15. [Routing](#15-routing)
16. [Styling and the design system](#16-styling-and-the-design-system)
17. [Cross-module connection: the activity log](#17-cross-module-connection-the-activity-log)
18. [Testing](#18-testing)
19. [Conventions cheat sheet](#19-conventions-cheat-sheet)
20. [Glossary](#20-glossary)
21. [Troubleshooting](#21-troubleshooting)

---

## 1. What the app is

**Personal OS** is a personal life-organiser for one person, built as a **Progressive Web App (PWA)**: a website that installs to the iPhone Home Screen (and as a desktop app on Windows) and works **fully offline**.

- **Built today:** the app shell, a **Home** screen (today across every module), Settings, the **Gym** module (workout logging, history, personal records) and **Food** v1 (recipes, weekly meal plan, shopping list), **Breakdance** v1 (skill tree, practice log, videos) and **Daily Learning** v1 (Java lessons, quizzes, spaced review).
- **Planned:** Tasks, Goals & Progress, more reminders (grocery, streak), and more Food and Learning features (see [roadmap](04-roadmap.md)).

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

    host["Cloudflare<br/>static hosting"]
    sentry["Sentry<br/>crash reports, optional"]
    future["Cloudflare Worker + D1<br/>daily reminder (docs/reminders.md); sync planned"]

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
│  │  ├─ food/                 recipes, weekly meal plan, shopping list (same layout as gym)
│  │  ├─ breakdance/           skill tree, practice log, videos (+ media/ for video helpers)
│  │  ├─ learning/             daily lessons, quizzes, spaced review (+ content/ for the lessons)
│  │  ├─ home/                 the start screen: one today card per module (each module's today.ts)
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

Each of `src/core`, `src/ui`, `src/features/gym`, `src/features/food`, `src/features/breakdance`, `src/features/learning` and `src/features/home` has its own short `README.md`.

## 5. The four layers and their rules

```mermaid
flowchart TB
    app["<b>app/</b><br/>router, tab bar, update banner"]
    gym["<b>features/gym</b>"]
    settings["<b>features/settings</b>"]
    food["<b>features/food</b>"]
    dance["<b>features/breakdance</b>"]
    learning["<b>features/learning</b>"]
    home["<b>features/home</b>"]
    future["features/tasks, goals…<br/>(future)"]
    ui["<b>ui/</b><br/>theme, Screen, ListRow, Button…"]
    core["<b>core/</b><br/>db, settings, activity, export, lib"]
    dexie[("Dexie → IndexedDB")]

    app --> home & gym & food & dance & learning & settings & future
    home -. "@/features/*/today" .-> gym & food & dance & learning
    home --> ui & core
    gym --> ui & core
    settings --> ui & core
    food --> ui & core
    dance --> ui & core
    learning --> ui & core
    future --> ui & core
    core --> dexie

    gym -. "only via public index.ts" .- settings

    classDef planned stroke-dasharray: 5 5,opacity:0.7
    class future planned
```

| Rule                                                                       | Why                                                    | Enforced by                    |
| -------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------ |
| `app/` only wires screens together; no business logic                      | One place to see the whole app                         | Review                         |
| A feature imports another feature **only via its `index.ts`** (or `today`) | Features can change internally without breaking others | ESLint `no-restricted-imports` |
| `ui/` never imports features, `core/db` or `app/`                          | The design system stays reusable and testable          | ESLint                         |
| `domain/` folders are pure TypeScript: no React, no database               | Logic is easy to unit-test and reason about            | ESLint                         |
| Screens never call Dexie directly; they use `data/` functions and hooks    | One place per feature that knows the storage details   | Convention                     |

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
    A->>A: ThemeProvider + GlobalStyle (light or dark, from the device Appearance choice)
    A->>A: UpdatePrompt registers the service worker
    A->>R: RouterProvider
    R->>R: "/" is the Home route
    R->>R: lazy: load the home chunk (screens/index.ts), RouteLoading meanwhile
    R->>G: TabLayout → HomeScreen
    G->>D: each module's use…Today hook runs its live query
    D-->>D: first open: creates or upgrades tables (db.version blocks)
    R->>B: four Today cards render (GymLayout seeds exercises on the first /gym visit)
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

**Food tables** (version 3):

```mermaid
erDiagram
    RECIPES ||--o{ RECIPE_INGREDIENTS : lists
    INGREDIENTS ||--o{ RECIPE_INGREDIENTS : "is used in"
    RECIPES ||--o{ MEAL_PLAN_ENTRIES : "is planned as"
    INGREDIENTS ||--o{ SHOPPING_CHECKS : "ticked as itemKey"

    RECIPES {
        string id PK
        string title
        string course "main, dessert"
        number servings "amounts are for this many"
        number prepMinutes
        number cookMinutes
        json steps "one string per step"
        number archivedAt "null if in the book"
    }
    INGREDIENTS {
        string id PK
        string name "Chicken breast"
        string key "chicken breast (for duplicates)"
        string aisle "guessed from the name"
    }
    RECIPE_INGREDIENTS {
        string id PK
        string recipeId FK
        string ingredientId FK
        number quantity "null = to taste"
        string unit "g kg ml l tsp tbsp pcs"
        string note "diced"
        number position
    }
    MEAL_PLAN_ENTRIES {
        string id PK
        string localDate "YYYY-MM-DD"
        string slot "lunch, dinner"
        string course "main, dessert"
        string recipeId FK "or null for free text"
        string title "free text, e.g. Eating out"
        number servings
    }
    SHOPPING_ITEMS {
        string id PK
        string weekStart "YYYY-MM-DD"
        string name "added by hand"
        number checkedAt
    }
    SHOPPING_CHECKS {
        string id PK "weekStart:itemKey"
        string weekStart
        string itemKey "ingredient id"
        number checkedAt
    }
```

**Breakdance tables** (version 4):

```mermaid
erDiagram
    DANCE_MOVES ||--o{ DANCE_LEVEL_CHANGES : "level history"
    DANCE_PRACTICES ||--o{ DANCE_PRACTICE_MOVES : "moves worked on"
    DANCE_MOVES ||--o{ DANCE_PRACTICE_MOVES : "practised in"
    DANCE_MOVES ||--o{ DANCE_VIDEOS : "clips"
    MEDIA_FILES ||--o| DANCE_VIDEOS : "video + thumbnail"

    DANCE_MOVES {
        string id PK "bd-six-step for starter moves"
        string name
        string branch "toprock godowns footwork freezes power"
        json prerequisiteIds "moves that come first"
        number position "order in the branch"
        number level "0 to 5"
        number isCustom "1 if you added it"
        number archivedAt "null if in the tree"
    }
    DANCE_LEVEL_CHANGES {
        string id PK
        string moveId FK
        number fromLevel
        number toLevel
        number occurredAt
    }
    DANCE_PRACTICES {
        string id PK
        string localDate "YYYY-MM-DD"
        number durationMinutes
        string notes
    }
    DANCE_PRACTICE_MOVES {
        string id PK
        string practiceId FK
        string moveId FK
        string localDate "copied from the practice"
    }
    DANCE_VIDEOS {
        string id PK
        string moveId FK
        string kind "attempt, reference"
        string fileId FK
        string thumbnailFileId FK
        number durationSeconds
        number sizeBytes
        number recordedAt
    }
    MEDIA_FILES {
        string id PK
        blob blob "device only, not exported"
        string mimeType
        number sizeBytes
    }
```

The shopping list itself is **not a table**: it is calculated from `MEAL_PLAN_ENTRIES` → `RECIPES` → `RECIPE_INGREDIENTS` every time (see [§11](#11-the-food-module)).

Every record except `SETTINGS` also has `createdAt`, `updatedAt` and `deletedAt` (see `BaseRecord` below). **Nothing is ever hard-deleted**: deleting sets `deletedAt`, and every query filters on `deletedAt === null`. This keeps future sync simple. The one exception is video data: deleting a clip soft-deletes its records but empties the stored file to free space on the phone.

**Schema versions** live in [`src/core/db/db.ts`](../src/core/db/db.ts):

| Version | Added                                                                                                  |
| ------- | ------------------------------------------------------------------------------------------------------ |
| 1       | `settings`, `activityLog`                                                                              |
| 2       | `exercises`, `workouts`, `workoutExercises`, `sets`                                                    |
| 3       | `recipes`, `ingredients`, `recipeIngredients`, `mealPlanEntries`, `shoppingItems`, `shoppingChecks`    |
| 4       | `danceMoves`, `danceLevelChanges`, `dancePractices`, `dancePracticeMoves`, `danceVideos`, `mediaFiles` |
| 5       | `learningCompletions`, `learningAttempts`, `learningReviews` (lessons themselves are bundled content)  |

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

## 11. The food module

Recipes, a weekly meal plan and a shopping list worked out from the plan. Module README: [`src/features/food`](../src/features/food/README.md).

### Which component renders which

```mermaid
flowchart TD
    FH["FoodHomeScreen<br/>/food"] --> WS["WeekSwitcher"]
    FH --> DC["DayCard ×7<br/>lunch/dinner × main/dessert cells"]
    MP["MealPickerScreen<br/>/food/plan"] --> CH["DayChips"]
    MP --> ST["Stepper (servings)"]
    SL["ShoppingListScreen<br/>/food/shopping"] --> CR["CheckRow ×N"]
    RL["RecipeLibraryScreen<br/>/food/recipes"]
    RD["RecipeDetailScreen<br/>/food/recipes/:id"] --> ST2["Stepper (scale servings)"]
    RF["RecipeFormScreen<br/>…/new, …/:id/edit"] --> IE["IngredientEditor"]

    DC -- "tap a cell" --> MP
    FH -- "shopping card" --> SL
    FH -- "recipe book" --> RL
    MP -- "New recipe" --> RF

    classDef screen fill:#2a2a3a,stroke:#6fe0a0,color:#fff
    classDef comp fill:#1c1c25,stroke:#555,color:#ddd
    class FH,MP,SL,RL,RD,RF screen
    class WS,DC,CH,ST,CR,ST2,IE comp
```

The week being viewed lives in the URL (`?week=YYYY-MM-DD`, read by `useSelectedWeek`), so moving between food screens and pressing Back keeps the same week.

### How the shopping list is worked out

```mermaid
sequenceDiagram
    autonumber
    participant S as ShoppingListScreen
    participant H as useShoppingList(week)
    participant L as loadShoppingList()
    participant P as loadWeekPlan()
    participant D as Dexie
    participant B as domain buildShoppingList()

    S->>H: render
    H->>L: live query
    L->>P: meals planned in the 7 days
    P->>D: mealPlanEntries between weekStart and +6
    P->>D: recipes for those entries
    L->>D: recipeIngredients + ingredients of those recipes
    L->>L: scale each amount: quantity × planned servings ÷ recipe servings
    L->>B: PlannedIngredient[] (free-text meals add nothing)
    B->>B: one line per ingredient, add up per unit family, group by aisle
    B-->>L: sections
    L->>D: shoppingChecks + shoppingItems for this week
    L-->>H: sections with ticks + hand-added items + counts
    Note over D,H: Any change to the plan, a recipe or a tick re-runs this automatically
```

### Which data each screen uses

| Screen                | Reads (hooks)                                  | Writes (data functions)                                                                                   |
| --------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `FoodHomeScreen`      | `useWeekPlan`, `useShoppingList`, `useRecipes` | —                                                                                                         |
| `MealPickerScreen`    | `useWeekPlan`, `useRecipes`                    | `planMeal`, `clearMeal`                                                                                   |
| `ShoppingListScreen`  | `useShoppingList`                              | `toggleShoppingLine`, `addShoppingItem`, `toggleShoppingItem`, `deleteShoppingItem`, `resetShoppingTicks` |
| `RecipeLibraryScreen` | `useRecipes`                                   | —                                                                                                         |
| `RecipeDetailScreen`  | `useRecipeDetail`                              | `archiveRecipe`                                                                                           |
| `RecipeFormScreen`    | `useRecipeDetail`, `useIngredientNames`        | `createRecipe`, `updateRecipe` (which call `findOrCreateIngredient`)                                      |

### Where to find things

| I want to change…                                      | Look in                                                                                    |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Which supermarket section an ingredient goes in        | `features/food/domain/aisles.ts` → `RULES`                                                 |
| How amounts are added up or shown ("1.1 kg", "2 tbsp") | `features/food/domain/units.ts`                                                            |
| How the list combines ingredients                      | `features/food/domain/shopping.ts`                                                         |
| Meal slots or courses                                  | `MEAL_SLOTS` / `COURSES` in `core/db/foodTypes.ts` (+ labels in `features/food/labels.ts`) |
| Units offered in the recipe form                       | `UNITS` in `core/db/foodTypes.ts` and `UNIT_OPTIONS` in `features/food/labels.ts`          |
| Food accent colours                                    | `food`, `foodSoft`, `gradients.food` in `ui/theme.ts`                                      |

## 12. The breakdance module

A skill tree of moves you rate 0–5, a practice log and video clips of your attempts. Module README: [`src/features/breakdance`](../src/features/breakdance/README.md).

### Which component renders which

```mermaid
flowchart TD
    DH["DanceHomeScreen<br/>/dance"] --> PR["PracticeRow ×3"]
    DH --> LM["LevelMeter"]
    BR["BranchScreen<br/>/dance/branches/:branch"] --> TN["TreeNodeRow ×N<br/>indented by depth, locked or open"]
    MD["MoveDetailScreen<br/>/dance/moves/:id"] --> LP["LevelPicker 0–5"]
    MD --> VT["VideoThumb ×N"]
    MF["MoveFormScreen<br/>…/new, …/:id/edit"]
    PF["PracticeFormScreen<br/>/dance/practice/new, /:id"] --> LP2["LevelPicker (compact)"]
    PH["PracticeHistoryScreen<br/>/dance/practice"] --> PR2["PracticeRow ×N"]
    VS["VideoScreen<br/>/dance/videos/:id"]
    CS["CompareScreen<br/>/dance/compare?a&b"]

    DH -- "a branch" --> BR
    BR -- "a move" --> MD
    MD -- "a clip" --> VS
    MD -- "Compare" --> CS
    VS -- "Compare with" --> CS
    DH -- "Log practice" --> PF

    classDef screen fill:#2a2a3a,stroke:#ff6ad5,color:#fff
    classDef comp fill:#1c1c25,stroke:#555,color:#ddd
    class DH,BR,MD,MF,PF,PH,VS,CS screen
    class PR,LM,TN,LP,VT,LP2,PR2 comp
```

`DanceLayout` wraps every breakdance screen and calls `ensureSeedMoves()`, which adds any missing starter moves (fixed ids like `bd-six-step`) without bringing back ones you removed.

### How the tree works

```mermaid
flowchart LR
    moves[("danceMoves<br/>level 0–5,<br/>prerequisiteIds[]")] --> layout["domain layoutBranch()<br/>order: after its prerequisites<br/>depth: steps from the branch root"]
    moves --> unlock["domain isUnlocked()<br/>every prerequisite at level ≥ 3"]
    moves --> next["domain suggestNext()<br/>unlocked, not yet clean,<br/>started ones first"]
    layout --> tree["BranchScreen tree"]
    unlock --> tree
    next --> home["Home: Practise next"]
```

- **Prerequisites can cross branches** (Corkscrew needs Cross step from Toprock). Within a branch they drive the indentation; from other branches they show as "After …".
- **Locked is advice, not a wall**: locked moves can still be opened, rated and practised.
- **Removing a move** (`archiveMove`) hides it; moves that needed it stop waiting for it. `updateMove` refuses prerequisite loops (`createsCycle`).

### Videos

```mermaid
sequenceDiagram
    autonumber
    participant M as MoveDetailScreen
    participant I as hidden file input
    participant V as media readVideoInfo()
    participant A as data addVideo()
    participant D as Dexie
    M->>I: Add my attempt / Add a reference clip
    I-->>M: File (camera, Photos or Files)
    M->>V: read length, draw an early frame to a canvas
    V-->>M: durationSeconds + JPEG thumbnail (or nulls)
    M->>A: file, kind, thumbnail
    A->>D: mediaFiles: video Blob, thumbnail Blob
    A->>D: danceVideos: metadata pointing at both
    Note over D: mediaFiles are left out of the JSON export
```

- Players get their source through `useBlobSource(ref, blob)`, which creates the temporary object URL and revokes it when the screen closes.
- **Compare** plays two clips stacked. Each has a start point ("Start here") so the same moment lines up; clip B is nudged back into step if it drifts more than 0.12 s.
- Deleting a clip soft-deletes its records but empties the stored Blob straight away, to free space.

### Which data each screen uses

| Screen                  | Reads (hooks)                             | Writes (data functions)                                       |
| ----------------------- | ----------------------------------------- | ------------------------------------------------------------- |
| `DanceHomeScreen`       | `useMoves`, `usePractices`, `useSettings` | —                                                             |
| `BranchScreen`          | `useMoves`                                | —                                                             |
| `MoveDetailScreen`      | `useMoveDetail`, `useMoves`               | `setMoveLevel`, `addVideo`, `archiveMove`                     |
| `MoveFormScreen`        | `useMoveDetail`, `useMoves`               | `createMove`, `updateMove`                                    |
| `PracticeFormScreen`    | `usePractice`, `useMoves`                 | `savePractice` (which calls `setMoveLevel`), `deletePractice` |
| `PracticeHistoryScreen` | `usePractices`                            | —                                                             |
| `VideoScreen`           | `useVideo`, `useMediaBlob`                | `updateVideo`, `deleteVideo`                                  |
| `CompareScreen`         | `useVideo` ×2, `useMediaBlob` ×2          | —                                                             |

### Where to find things

| I want to change…                        | Look in                                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| The starter moves, their order or links  | `features/breakdance/data/seedMoves.ts`                                                                       |
| The unlock rule or "Practise next" order | `features/breakdance/domain/tree.ts` (`UNLOCK_LEVEL` is also in `core/db/danceTypes.ts`)                      |
| Level names and hints                    | `LEVEL_LABELS` / `LEVEL_HINTS` in `features/breakdance/labels.ts`                                             |
| Branches                                 | `DANCE_BRANCHES` in `core/db/danceTypes.ts` and `BRANCH_ORDER` in `domain/tree.ts` (a test checks they match) |
| Maximum video size                       | `MAX_VIDEO_BYTES` in `features/breakdance/data/videos.ts`                                                     |
| Breakdance accent colours                | `dance`, `danceSoft`, `gradients.dance`, `shadows.glowDance` in `ui/theme.ts`                                 |

## 13. The learning module

Daily Java: one short lesson a day with a 3-question quiz, spaced review of earlier questions, and a streak. Module README: [`src/features/learning`](../src/features/learning/README.md).

### Content versus progress

```mermaid
flowchart LR
    subgraph bundled["Bundled content (read-only, in the code)"]
        pack["content/java/part1–3.ts<br/>30 topics × lesson + 3 questions"]
    end
    subgraph db["Progress (Dexie v5)"]
        comp[("learningCompletions<br/>lesson finished on a day")]
        att[("learningAttempts<br/>every answer")]
        rev[("learningReviews<br/>one per question: box + due date")]
    end
    pack -- "loadPack(): its own JS chunk" --> screens["Learn screens"]
    screens -- "recordAnswer()" --> att
    screens -- "recordAnswer()" --> rev
    screens -- "completeLesson()" --> comp
    comp -- "lesson_completed" --> log[("activityLog")]
```

- **Lessons are code, not data**: a content update ships with the app and can never overwrite progress. Progress refers to topics and questions by permanent string ids (`java-records`, `java-records-2`).
- The pack is loaded with a dynamic `import()`, so it's a separate chunk: the main bundle stays small, and the service worker still precaches it for offline use.
- `content.test.ts` checks the pack: unique ids, answers in range, no duplicate options, closed code fences, a code example in every lesson.

### A day's session

```mermaid
sequenceDiagram
    autonumber
    participant H as LearnHomeScreen
    participant L as LessonScreen
    participant Q as QuizRunner
    participant P as data/progress
    H->>H: pickTodaysTopic(): finished today, else next unfinished
    H->>L: open /learn/topics/:id
    L->>L: read the lesson (LessonBody renders the Markdown subset)
    L->>Q: Start quiz
    loop each question
        Q->>P: recordAnswer(): attempt + next Leitner box
    end
    Q->>L: Finish (correct, total)
    L->>P: completeLesson(): completion + activity
```

- **Spaced review** uses Leitner boxes 1–5, due after 1, 3, 7, 14 and 30 days. A right answer moves a question up a box; a wrong one sends it back to box 1 (due tomorrow). `/learn/review` takes up to 10 due questions, most overdue first.
- **Options are shuffled** with a seed from the question id (`optionOrder`), so authors can put the right answer anywhere and a question always looks the same.
- **Streak** = days in a row with at least one finished lesson. It survives until the end of today if yesterday was done.

### Which data each screen uses

| Screen            | Reads (hooks)                                                  | Writes (data functions)                             |
| ----------------- | -------------------------------------------------------------- | --------------------------------------------------- |
| `LearnHomeScreen` | `usePack`, `useCompletions`, `useDueReviews`, `useAnswerStats` | —                                                   |
| `LessonScreen`    | `usePack`, `useDueReviews`                                     | `recordAnswer` (via `QuizRunner`), `completeLesson` |
| `ReviewScreen`    | `usePack`, `useDueReviews`                                     | `recordAnswer` (via `QuizRunner`)                   |
| `TopicsScreen`    | `usePack`, `useCompletions`                                    | —                                                   |

### Where to find things

| I want to change…            | Look in                                                                                             |
| ---------------------------- | --------------------------------------------------------------------------------------------------- |
| A lesson or question         | `features/learning/content/java/part*.ts` (never change an id; bump `version` in `java/index.ts`)   |
| Add a new track              | A new pack next to `content/java`, loaded from `content/loadPack.ts`                                |
| Review intervals             | `REVIEW_INTERVALS` in `features/learning/domain/schedule.ts`                                        |
| Which lesson is "today's"    | `pickTodaysTopic` in `domain/schedule.ts`                                                           |
| Questions per review session | `REVIEW_SESSION_SIZE` in `features/learning/labels.ts`                                              |
| What lessons can format      | `domain/markdown.ts` (parser) and `components/LessonBody.tsx`                                       |
| Learning accent colours      | `learn`, `learnSoft`, `gradients.learn`, `shadows.glowLearn` in `ui/theme.ts`; `font.mono` for code |

## 14. The Home screen

`/` shows a greeting, today's date, and one card per module saying where it stands today. Tapping a card goes to the most useful place: the workout log when one is running, today's lesson, a new practice, the meal plan.

```mermaid
flowchart LR
    H["features/home<br/>HomeScreen + TodayCard"] --> G["@/features/gym/today<br/>useGymToday"]
    H --> F["@/features/food/today<br/>useFoodToday"]
    H --> D["@/features/breakdance/today<br/>useDanceToday"]
    H --> L["@/features/learning/today<br/>useLearningToday"]
    G & F & D & L --> T["TodaySummary<br/>(core/lib/today.ts)"]
```

- **Home owns no data and no wording.** Each module has a `today.ts` with a pure `summarise…Today()` (unit-tested in `today.test.ts`) and a `use…Today()` hook that feeds it live queries. Both return a `TodaySummary`: headline, optional detail, optional label/value lines, link, action label, and `live` for a workout in progress.
- **`today` is each module's second public entry.** The lint boundary rule allows `@/features/<name>/today` as well as the index. The hook is kept out of the index on purpose: the router imports every index, so exporting the hook there would pull the module's data code into the app shell (it grew from 383 KB to 521 KB when tried).
- Settings moved from the tab bar to a gear button on Home, keeping the tab bar at five items.
- Seeds still run in the module layouts. Before the Dance tab has ever been opened, the dance card says "Start your skill tree" instead of "0 of 0 moves".

| Card  | Shows                                                                           | Opens                                    |
| ----- | ------------------------------------------------------------------------------- | ---------------------------------------- |
| Gym   | Workout in progress (pulsing), or today's workout, or the last one              | The log, the workout, or `/gym`          |
| Food  | Today's lunch and dinner (desserts appended), items left on the shopping list   | `/food`                                  |
| Dance | Today's practice time, or the next move to practise; week sessions; moves clean | `/dance/practice/new`                    |
| Learn | Today's lesson, or that it's done with the score; streak; reviews due           | The lesson, `/learn/review`, or `/learn` |

## 15. Routing

```mermaid
flowchart LR
    root["/ (TabLayout + tab bar)"] --> idx["/<br/>HomeScreen"]
    root --> gym["/gym (GymLayout)"]
    root --> food["/food"]
    root --> dance["/dance (DanceLayout)"]
    root --> learn["/learn"]
    root --> set["/settings"]
    root --> any["* → redirect to /"]

    gym --> g0["/gym<br/>GymHomeScreen"]
    gym --> g1["/gym/workouts/:workoutId<br/>WorkoutDetailScreen"]
    gym --> g2["…/:workoutId/log<br/>WorkoutLogScreen"]
    gym --> g3["…/:workoutId/edit<br/>WorkoutEditScreen"]
    gym --> g4["…/:workoutId/add-exercise<br/>AddExerciseScreen"]
    gym --> g5["/gym/exercises<br/>ExerciseLibraryScreen"]
    gym --> g6["/gym/exercises/new<br/>ExerciseFormScreen"]
    gym --> g7["/gym/exercises/:exerciseId<br/>ExerciseDetailScreen"]
    gym --> g8["…/:exerciseId/edit<br/>ExerciseFormScreen"]

    food --> f0["/food<br/>FoodHomeScreen"]
    food --> f1["/food/plan?week&date&slot&course<br/>MealPickerScreen"]
    food --> f2["/food/shopping?week<br/>ShoppingListScreen"]
    food --> f3["/food/recipes<br/>RecipeLibraryScreen"]
    food --> f4["/food/recipes/new · /:recipeId/edit<br/>RecipeFormScreen"]
    food --> f5["/food/recipes/:recipeId<br/>RecipeDetailScreen"]

    dance --> d0["/dance<br/>DanceHomeScreen"]
    dance --> d1["/dance/branches/:branch<br/>BranchScreen"]
    dance --> d2["/dance/moves/:moveId<br/>MoveDetailScreen"]
    dance --> d3["/dance/moves/new · /:moveId/edit<br/>MoveFormScreen"]
    dance --> d4["/dance/practice<br/>PracticeHistoryScreen"]
    dance --> d5["/dance/practice/new · /:practiceId<br/>PracticeFormScreen"]
    dance --> d6["/dance/videos/:videoId<br/>VideoScreen"]
    dance --> d7["/dance/compare?a&b<br/>CompareScreen"]

    learn --> l0["/learn<br/>LearnHomeScreen"]
    learn --> l1["/learn/topics<br/>TopicsScreen"]
    learn --> l2["/learn/topics/:topicId<br/>LessonScreen"]
    learn --> l3["/learn/review<br/>ReviewScreen"]
```

- The app-level router is [`src/app/router.tsx`](../src/app/router.tsx). Each feature exports its own route object (`homeRoutes`, `gymRoutes`, `foodRoutes`, `breakdanceRoutes`, `learningRoutes`, `settingsRoutes`) from its `index.tsx`, and the app mounts it.
- **Each feature is its own code chunk.** Routes don't import screens directly: they use `lazy: screen('GymHomeScreen')`, where `screen = lazyScreens(() => import('./screens'))` ([`core/lib/lazyRoute.ts`](../src/core/lib/lazyRoute.ts)) and `screens/index.ts` re-exports every screen of the feature. One dynamic import per feature means one chunk per feature, fetched the first time any of its routes opens.
- The main bundle holds only the app shell (router, tab bar, theme, `ui/`, `core/`). The service worker precaches every chunk, so after install nothing waits on the network. While the first chunk loads on app start, the root route's `HydrateFallback` (`app/RouteLoading.tsx`) shows a blank screen in the page colour.
- Tabs: Home, Gym, Food, Dance, Learn. Settings is not a tab; it opens from the gear button on Home, and its back button returns there.
- `chunkSizeWarningLimit` in `vite.config.ts` is 500 KB: a build warning means something large slipped into the shell.
- Screens guard themselves: e.g. `WorkoutLogScreen` redirects to the summary if the workout is already finished, and to `/gym` if it doesn't exist.

## 16. Styling and the design system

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
- **Two themes.** Never hard-code a colour in a component; add the token to both `lightTheme` and `darkTheme` in `theme.ts`.
- **Wide screens** (≥ 900 px) get the sidebar instead of the tab bar. Use `var(--sidebar-width)` for anything `position: fixed`, and `Screen wide` for grids.
- **Reuse before you build:** most screens are just `Screen` + `ListSection` + `ListRow` + `StatGrid`.
- **Exported styled pieces go in a `.ts` / `.styles.ts` file** (e.g. `IconBadge.ts`, `shared.styles.ts`). `.tsx` files export only React components, or React Fast Refresh (instant reload) stops working.
- **iOS details:** respect the safe areas (`theme.layout.safeTop` etc.), keep inputs at 16px or more (otherwise iOS zooms in), and use `bottomInset` so content isn't hidden behind the floating tab bar.

## 17. Cross-module connection: the activity log

Modules never read each other's tables. When something worth remembering happens, a module **records an activity**. Future modules (Goals, Home) read the log.

```mermaid
flowchart LR
    gym["Gym<br/>finishWorkout()"] -- "workout_completed<br/>pr_set" --> ra["core/activity<br/>recordActivity()"]
    dance["Breakdance<br/>savePractice(), setMoveLevel()"] -- "practice_logged<br/>move_level_changed" --> ra
    tasks["Tasks (future)"] -. "task_completed" .-> ra
    learn["Learning<br/>completeLesson()"] -- "lesson_completed" --> ra
    ra --> log[("activityLog table")]
    log -. reads .-> goals["Goals & Progress (future)"]
    log -. reads .-> home["Home screen (future)"]

    classDef planned stroke-dasharray: 5 5,opacity:0.7
    class tasks,goals,home planned
```

`kind` must be `snake_case` (validated). Use `value` for the headline number (e.g. volume in kg) and `metadata` for extra detail.

## 18. Testing

| What                                         | Where                                               | How                                                                                  |
| -------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Pure logic (dates, units, 1RM, PRs, parsing) | `*.test.ts` next to the code                        | Plain Vitest, no setup                                                               |
| Data functions and queries                   | `features/*/data/data.test.ts`, `core/core.test.ts` | Real Dexie on `fake-indexeddb`; each test gets a fresh database via `createTestDb()` |
| Database upgrades                            | `data.test.ts` → "database upgrade"                 | Create an old-version database, open it with the current schema, check data survived |
| Components                                   | `ui/SegmentedControl.test.tsx`                      | Testing Library + `renderWithTheme()`                                                |
| Whole app                                    | Manual, in the browser at phone size                | Checklist in [deployment.md](deployment.md)                                          |

```powershell
npm run test         # once
npm run test:watch   # re-runs on save
```

Rule of thumb: **new logic → a domain test; new data function → a data test; new schema version → an upgrade test.**

## 19. Conventions cheat sheet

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

## 20. Glossary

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

## 21. Troubleshooting

| Problem                                                                  | Fix                                                                                                                                                                                             |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I changed code but the installed app/preview shows the old version       | The service worker serves the cached build. Use `npm run dev` (no service worker), or in dev tools → Application → Service workers → _Unregister_, then reload                                  |
| "VersionError" or a missing table after editing `db.ts`                  | You edited an existing `version()` block. Never do that: add a new version instead. To reset locally, dev tools → Application → IndexedDB → delete `personal-os` (this deletes your local data) |
| Lint error "Fast refresh only works when a file only exports components" | Move exported styled components or helper functions into a `.ts` file                                                                                                                           |
| Lint error about restricted imports                                      | You imported another feature's internals or broke a layer rule; see [§5](#5-the-four-layers-and-their-rules)                                                                                    |
| Styles look unthemed in a test                                           | Render with `renderWithTheme()` from `src/test/render.tsx`                                                                                                                                      |
| A number input jumps while typing                                        | Use the `NumberCell` pattern in `SetRow.tsx`: it keeps a local draft while focused                                                                                                              |
