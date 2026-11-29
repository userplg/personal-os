# Adding a Feature

> A practical recipe. Read the [Developer guide](developer-guide.md) first for the big picture.
>
> **Project rule:** only build features that have been agreed. Check [04-roadmap.md](04-roadmap.md), and record any architectural decision in [decisions.md](decisions.md).

## Contents

1. [Where does my code go?](#1-where-does-my-code-go)
2. [The standard workflow](#2-the-standard-workflow)
3. [Example A: add a field to an existing record (workout notes)](#3-example-a-add-a-field-to-an-existing-record-workout-notes)
4. [Example B: add a setting (default rest time)](#4-example-b-add-a-setting-default-rest-time)
5. [Example C: change the database schema (new index or table)](#5-example-c-change-the-database-schema-new-index-or-table)
6. [Example D: add a whole new module (e.g. Tasks)](#6-example-d-add-a-whole-new-module-eg-tasks)
7. [Checklist before you open a pull request](#7-checklist-before-you-open-a-pull-request)

---

## 1. Where does my code go?

```mermaid
flowchart TD
    q([I am writing…]) --> a{Pure calculation or rule?<br/>e.g. 1RM, streaks, parsing}
    a -- yes --> domain["features/&lt;module&gt;/domain/<br/>+ a *.test.ts next to it"]
    a -- no --> b{Reads or writes<br/>the database?}
    b -- yes --> c{Used by one module only?}
    c -- yes --> data["features/&lt;module&gt;/data/<br/>writes: &lt;thing&gt;.ts · reads: queries.ts · hooks: hooks.ts"]
    c -- "no (settings, activity, export)" --> coreS["core/&lt;service&gt;/"]
    b -- no --> d{A table or record type?}
    d -- yes --> dbt["core/db/ types + a new db.version()"]
    d -- no --> e{UI?}
    e -- yes --> f{Generic and reusable<br/>by any module?}
    f -- yes --> ui["ui/ (+ export it from ui/index.ts)"]
    f -- no --> g{A whole screen?}
    g -- yes --> screens["features/&lt;module&gt;/screens/<br/>+ a route in the module's index.tsx"]
    g -- no --> comps["features/&lt;module&gt;/components/"]
    e -- no --> h{Small helper used everywhere?<br/>dates, units, money}
    h -- yes --> lib["core/lib/"]
    h -- no --> ask(["Not sure? Ask, or put it in the module<br/>and move it once a second module needs it"])
```

## 2. The standard workflow

Build from the inside out: logic first, then data, then UI. Each layer is tested before the next one uses it.

```mermaid
flowchart LR
    s1["1 Agree scope<br/>roadmap / decisions"] --> s2["2 Schema<br/>core/db (if needed)"]
    s2 --> s3["3 Domain logic<br/>+ unit tests"]
    s3 --> s4["4 Data functions<br/>+ data tests"]
    s4 --> s5["5 Hooks<br/>useLiveQuery"]
    s5 --> s6["6 UI<br/>components, screens, routes"]
    s6 --> s7["7 Try it<br/>npm run dev, phone size"]
    s7 --> s8["8 npm run check<br/>+ update docs"]
```

| Step                 | Command                                                           |
| -------------------- | ----------------------------------------------------------------- |
| Run the app          | `npm run dev`, then open dev tools → device toolbar → iPhone size |
| Tests on save        | `npm run test:watch`                                              |
| Everything CI checks | `npm run check`                                                   |
| Format               | `npm run format`                                                  |

---

## 3. Example A: add a field to an existing record (workout notes)

**Goal:** let the user write notes on a workout, shown on the summary.

`WorkoutRecord` already has a `notes: string | null` field (planned in the schema), so **no database version change is needed**. A new field that isn't **indexed** never needs one either: IndexedDB stores whole objects, and only the fields listed in `stores()` are indexed.

```mermaid
flowchart LR
    t["data.test.ts<br/>updateWorkoutNotes test"] --> d["data/workouts.ts<br/>updateWorkoutNotes()"]
    d --> e["components/WorkoutEditor.tsx<br/>notes textarea"]
    d --> v["screens/WorkoutDetailScreen.tsx<br/>show notes"]
```

**1. Data function** in `src/features/gym/data/workouts.ts`:

```ts
export async function updateWorkoutNotes(database: PersonalOsDb, id: string, notes: string) {
  const trimmed = notes.trim();
  await database.workouts.update(id, { notes: trimmed || null, updatedAt: Date.now() });
}
```

**2. Test** in `src/features/gym/data/data.test.ts`:

```ts
it('saves and clears workout notes', async () => {
  const workout = await startWorkout(database);
  await updateWorkoutNotes(database, workout.id, '  Felt strong  ');
  expect((await database.workouts.get(workout.id))?.notes).toBe('Felt strong');
  await updateWorkoutNotes(database, workout.id, '   ');
  expect((await database.workouts.get(workout.id))?.notes).toBeNull();
});
```

**3. UI:** add a styled textarea to `WorkoutEditor.tsx` (copy the draft-while-editing pattern from the name input: keep local state, save `onBlur`). Show `workout.notes` on `WorkoutDetailScreen` inside a `ListSection header="Notes"`.

**4.** Run `npm run check`, try it in the browser, and add a line to the roadmap's implementation notes.

---

## 4. Example B: add a setting (default rest time)

Settings are stored one record per key and validated by Zod with defaults, so **adding one needs no migration**.

```mermaid
flowchart LR
    sc["core/settings/schema.ts<br/>restSeconds field"] --> ss["SettingsScreen<br/>SegmentedControl row"]
    sc --> use["useSettings() in<br/>ExerciseCard / WorkoutLogScreen"]
    use --> rt["restTimer.start(restSeconds)"]
```

**1. Schema** in `src/core/settings/schema.ts`. `.catch()` makes missing or invalid values fall back to the default:

```ts
export const settingsSchema = z.object({
  weightUnit: z.enum(['kg', 'lb']).catch('kg'),
  currency: z.enum(CURRENCIES).catch('GBP'),
  weekStart: z.enum(['monday', 'sunday']).catch('monday'),
  restSeconds: z.union([z.literal(60), z.literal(90), z.literal(120), z.literal(180)]).catch(90),
});
```

**2. Update the defaults test** in `src/core/core.test.ts` (it lists every default on purpose).

**3. Settings UI** in `src/features/settings/screens/SettingsScreen.tsx`: add a `ListRow` with a `SegmentedControl` like the existing ones (`updateSetting('restSeconds', value)`).

**4. Use it:** in `WorkoutLogScreen`, read `const { restSeconds } = useSettings()` and call `restTimer.start(restSeconds)`.

---

## 5. Example C: change the database schema (new index or table)

You need a new database version when you **add a table**, **add or change an index**, or **transform existing data**.

```mermaid
flowchart TD
    need{What changes?} -- "new field, not queried by" --> none["No version needed:<br/>just add it to the type"]
    need -- "new table, or a field you query/sort by" --> v["Add this.version(n+1).stores(…)"]
    need -- "existing data must change shape" --> up["Add this.version(n+1)…upgrade(tx => …)"]
    v --> test["Upgrade test: create v n, open with v n+1"]
    up --> test
    test --> doc["Update the version table in developer-guide.md §8<br/>and 03-database-design.md"]
```

**Rules**

1. **Never edit an existing `version()` block.** Devices already on that version will not re-run it.
2. A new version lists **only the tables that change**.
3. Every new table's records extend `BaseRecord` (UUIDv7 `id`, timestamps, `deletedAt`).

**Example:** index workouts by `localDate` (e.g. for a calendar view) and add a `bodyMeasurements` table.

`src/core/db/gymTypes.ts`:

```ts
export interface BodyMeasurementRecord extends BaseRecord {
  localDate: LocalDate;
  bodyWeightKg: number | null;
}
```

`src/core/db/db.ts`:

```ts
bodyMeasurements!: Table<BodyMeasurementRecord, string>;

// …inside the constructor, after version(2):

// v3 — calendar view + body measurements.
this.version(3).stores({
  workouts: 'id, startedAt, localDate', // added localDate index
  bodyMeasurements: 'id, localDate',
});
```

If existing data must be transformed:

```ts
this.version(3)
  .stores({ workouts: 'id, startedAt, localDate' })
  .upgrade((tx) =>
    tx
      .table('workouts')
      .toCollection()
      .modify((workout) => {
        workout.localDate ??= toLocalDate(workout.startedAt);
      }),
  );
```

**Upgrade test** (copy the pattern in `data.test.ts` → "database upgrade"): create a database with the previous versions using plain `Dexie`, add a record, close it, open it with `PersonalOsDb`, and assert `verno` and that the data survived.

Also update the export test if it lists tables, and the version table in [developer-guide.md §8](developer-guide.md#8-the-data-model).

---

## 6. Example D: add a whole new module (e.g. Tasks)

```mermaid
flowchart TD
    subgraph core_changes["core/"]
        types["db/tasksTypes.ts<br/>TaskRecord…"]
        ver["db/db.ts<br/>this.version(n+1): tasks table"]
        mod["db/types.ts MODULES<br/>('tasks' is already listed)"]
    end

    subgraph feature["features/tasks/"]
        idx["index.tsx<br/>export const tasksRoutes"]
        dom["domain/ + tests<br/>e.g. recurrence"]
        dat["data/ + tests<br/>tasks.ts, queries.ts, hooks.ts"]
        scr["screens/<br/>TasksHomeScreen…"]
        cmp["components/"]
        rd["README.md"]
    end

    subgraph app_changes["app/"]
        router["router.tsx<br/>add tasksRoutes"]
        tab["TabLayout.tsx<br/>add a tab + icon"]
    end

    types --> ver
    ver --> dat
    dom --> dat
    dat --> scr
    cmp --> scr
    scr --> idx
    idx --> router
    router --> tab
    dat -- "recordActivity('tasks', 'task_completed')" --> act[("activityLog")]
```

**Steps**

1. **Agree the scope** (roadmap phase) and the data model ([03-database-design.md](03-database-design.md) already sketches most modules).
2. **Types + schema:** add `src/core/db/tasksTypes.ts`, export the types from `core/db/index.ts`, and add a new `this.version(n + 1)` in `db.ts` with the module's tables. Write the upgrade test.
3. **Create the folder.** Mirror the gym module:
   ```
   src/features/tasks/
   ├─ index.tsx          export const tasksRoutes: RouteObject = { path: 'tasks', … }
   ├─ README.md          what the module does, its files, its routes
   ├─ domain/            pure logic + domain.test.ts
   ├─ data/              writes, queries.ts, hooks.ts + data.test.ts
   ├─ components/
   └─ screens/
      └─ index.ts        re-exports every screen (the feature's lazy chunk)
   ```
4. **Domain logic first**, with tests (e.g. "next occurrence of a recurring task").
5. **Data functions**, with tests using `createTestDb()`. Use `newRecordBase()` for new records and soft deletes. Call `recordActivity(database, { module: 'tasks', kind: 'task_completed', … })` for events other modules may care about.
6. **Hooks** in `data/hooks.ts` wrapping your queries with `useLiveQuery`.
7. **Screens:** start each with `<Screen title="Tasks">` and build from `ui/` parts (`ListSection`, `ListRow`, `Button`, `StatGrid`, `EmptyState`).
8. **Routes:** re-export every screen from `screens/index.ts`. In `index.tsx`, create `const screen = lazyScreens(() => import('./screens'));` (from `@/core/lib/lazyRoute`), give each route `lazy: screen('TasksHomeScreen')` instead of an `element`, export `tasksRoutes`, and add it next to `gymRoutes` in `src/app/router.tsx`. Never import a screen statically from `index.tsx`, or the feature lands back in the main bundle.
9. **Tab:** add `{ to: '/tasks', label: 'Tasks', icon: … }` to `TABS` in `src/app/TabLayout.tsx`. Add the icon to `ui/icons.tsx` and export it from `ui/index.ts`.
10. **Home card:** add `today.ts` with a pure `summariseTasksToday()` (plus `today.test.ts`) and a `useTasksToday()` hook returning a `TodaySummary` (`core/lib/today.ts`), then add a `TodayCard` in `features/home/screens/HomeScreen.tsx`. Home imports it from `@/features/tasks/today`; don't re-export it from `index.tsx`, or the module's data code lands in the main bundle.
11. **Accent colour (optional):** add e.g. `tasks` and `tasksSoft` to `theme.colors` in `ui/theme.ts`.
12. **Docs:** module README, a line in the folder map and diagrams in [developer-guide.md](developer-guide.md), flows in [user-flows.md](user-flows.md), and a roadmap status update.

> The tab bar is designed for up to 5 tabs and is now full (Home, Gym, Food, Dance, Learn). A new module needs a decision first: reach it from its Home card, or add a "More" tab.

---

## 7. Checklist before you open a pull request

- [ ] The feature was agreed (roadmap / decision log)
- [ ] Logic lives in `domain/` and has unit tests
- [ ] New data functions have tests; new schema versions have an upgrade test
- [ ] No existing `db.version()` block was edited
- [ ] New records use `newRecordBase()`; deletes are soft (`deletedAt`)
- [ ] Weights in kg, money in pence, days as `YYYY-MM-DD`
- [ ] No hard-coded colours or sizes: everything comes from `theme.ts`
- [ ] Styling props use `$`; exported styled pieces live in `.ts` files
- [ ] Async UI actions catch errors with `reportError`
- [ ] Works at phone size (375 × 812) and with the keyboard open
- [ ] `npm run check` passes
- [ ] Docs updated: module README, developer guide, user flows, roadmap
- [ ] No secrets, `.env` files or personal data committed (the repo is public)
