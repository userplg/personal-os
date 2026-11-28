# Gym module

Workout logging: exercises, workouts, sets, history and personal records. Mounted at `/gym`.

Diagrams: [developer guide §10](../../../docs/developer-guide.md#10-the-gym-module-file-by-file) · [user flows](../../../docs/user-flows.md).

```mermaid
flowchart LR
    screens["screens/"] --> components["components/"]
    screens & components --> hooks["data/hooks.ts"]
    screens & components --> writes["data/workouts.ts<br/>data/exercises.ts"]
    hooks --> queries["data/queries.ts"]
    writes --> queries
    queries & writes --> domain["domain/"]
    queries & writes --> db[("core/db")]
```

## Files

| Path                                                         | What it does                                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `index.tsx`                                                  | **Public API.** Exports `gymRoutes`, the only thing the app imports from this module |
| `screens/GymLayout.tsx`                                      | Wraps every gym route: seeds the exercise library, shows the rest timer              |
| `screens/GymHomeScreen.tsx`                                  | Start/resume a workout, library link, history                                        |
| `screens/WorkoutLogScreen.tsx`                               | Logging an in-progress workout (clock, Finish, Discard)                              |
| `screens/WorkoutEditScreen.tsx`                              | Editing a finished workout                                                           |
| `screens/WorkoutDetailScreen.tsx`                            | Summary: stats, sets, PRs                                                            |
| `screens/AddExerciseScreen.tsx`                              | Exercise picker for a workout                                                        |
| `screens/ExerciseLibraryScreen.tsx`                          | Searchable list of exercises                                                         |
| `screens/ExerciseDetailScreen.tsx`                           | One exercise's records and history                                                   |
| `screens/ExerciseFormScreen.tsx`                             | Create or edit a custom exercise                                                     |
| `components/WorkoutEditor.tsx`                               | Shared body of the log and edit screens                                              |
| `components/ExerciseCard.tsx`                                | One exercise in a workout, with its sets table                                       |
| `components/SetRow.tsx`                                      | One set row: inputs, tick, warm-up/delete                                            |
| `components/RestTimerBar.tsx`                                | Floating rest countdown                                                              |
| `components/ExerciseList.tsx`                                | Search and grouping, used by the library and picker                                  |
| `components/SetLine.tsx`, `setLabels.ts`, `shared.styles.ts` | Small shared pieces                                                                  |
| `data/workouts.ts`                                           | **Writes**: start, add exercise/set, tick, finish, delete…                           |
| `data/exercises.ts`                                          | **Writes**: seed, create, update, archive exercises                                  |
| `data/queries.ts`                                            | **Reads**: workout detail, history, previous sets, records                           |
| `data/hooks.ts`                                              | Live-query React hooks wrapping `queries.ts`                                         |
| `data/seedExercises.ts`                                      | Built-in exercise library (stable ids; never rename, only add)                       |
| `domain/sets.ts`                                             | 1RM (Epley), volume, "has required values"                                           |
| `domain/records.ts`                                          | Personal records and "records beaten this session"                                   |
| `domain/format.ts`                                           | Durations, clocks, number parsing ("62,5" → 62.5)                                    |
| `hooks/useRestTimer.ts`                                      | Rest timer state (stored in localStorage)                                            |
| `hooks/useNow.ts`                                            | Ticking clock                                                                        |
| `describe.ts`, `labels.ts`                                   | Display text for sets, records, muscles, equipment                                   |

## Key behaviours

- **Everything saves immediately**, so a workout survives the app being closed at any point.
- **One active workout at a time.** `startWorkout` returns the existing one if there is one.
- **Finishing discards unticked sets** and exercises left with no sets.
- **PRs are calculated, not stored**, so they stay correct after edits. The first session of an exercise sets none.
- **Weights are stored in kg** and converted for display using the user's setting.

## Tests

- `domain/domain.test.ts`: calculations and parsing.
- `data/data.test.ts`: full workout journeys, history, PRs, deletes and the v1 → v2 database upgrade.
