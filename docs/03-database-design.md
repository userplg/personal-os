# 03 — Database Design

> Status: **Accepted** · Last updated: 2026-11-28
>
> **Storage engine:** IndexedDB via **Dexie** (PWA approach). The tables below are written in SQL notation for readability. In code, each table is a Dexie table storing records with **camelCase** field names (`created_at` → `createdAt`), and the indexes are declared in the Dexie schema string. The same design maps directly to the Cloudflare D1 (SQLite) tables used for sync later.
>
> Only the **core** and **MVP module** tables will be created in the MVP. The other modules' tables are a forward-looking sketch to check the design holds together; they will be revisited before each module is built.

## 1. Conventions (apply to every table)

| Convention            | Rule                                                                                                                                         | Why                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Primary key           | `id TEXT` — UUIDv7, generated on the device                                                                                                  | Offline creation, sync-safe, time-ordered for index locality   |
| Timestamps            | `created_at`, `updated_at` — INTEGER, Unix ms, UTC                                                                                           | Sync conflict resolution, sorting                              |
| Deletes               | `deleted_at INTEGER NULL` (soft delete); purge later                                                                                         | Deletes must sync; enables undo                                |
| Instants vs. dates    | **Instants** (when something happened) = UTC ms. **Calendar dates** (meal plan day, habit day, due date) = `TEXT 'YYYY-MM-DD'` in local time | A habit done on "Tuesday" must stay on Tuesday when you travel |
| Weights               | Stored in **kg** (`REAL`); converted for display                                                                                             | One canonical unit, no mixed data                              |
| Distances / durations | metres (`REAL`), seconds (`INTEGER`)                                                                                                         | Canonical units                                                |
| Money                 | `INTEGER` minor units (pence) + `currency TEXT`                                                                                              | No floating-point rounding errors                              |
| Enums                 | `TEXT` with CHECK constraint / Zod enum                                                                                                      | Readable, easy to migrate                                      |
| Flexible data         | `TEXT` JSON only where structure genuinely varies                                                                                            | Keep queryable data in columns                                 |
| Ordering              | `position REAL` (fractional indexing) for user-ordered lists                                                                                 | Reorder without rewriting every row; sync-friendly             |
| Ownership             | `user_id` added only on the **Supabase** side (RLS)                                                                                          | Local DB is single-user by definition                          |

Naming: `snake_case`, plural table names, foreign keys `<entity>_id`.

## 2. Core tables (MVP)

```sql
settings (
  key TEXT PRIMARY KEY,          -- e.g. 'units.weight', 'locale.week_start'
  value TEXT NOT NULL,           -- JSON-encoded
  updated_at INTEGER NOT NULL
)

activity_log (
  id TEXT PRIMARY KEY,
  module TEXT NOT NULL,          -- 'gym' | 'tasks' | 'food' | ...
  kind TEXT NOT NULL,            -- 'workout_completed' | 'pr_set' | 'task_completed' | ...
  entity_type TEXT, entity_id TEXT,
  occurred_at INTEGER NOT NULL,
  local_date TEXT NOT NULL,      -- 'YYYY-MM-DD' for daily views/streaks
  value REAL,                    -- optional numeric payload (volume, minutes...)
  metadata TEXT,                 -- JSON
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
)
-- INDEX (module, kind, occurred_at), INDEX (local_date)

attachments (                    -- used later by Food (photos) and Breakdance (video)
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,            -- 'image' | 'video'
  local_uri TEXT,                -- file in app's document directory
  remote_path TEXT,              -- storage path once synced (later)
  mime_type TEXT, size_bytes INTEGER, duration_ms INTEGER, width INTEGER, height INTEGER,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
)
```

Migrations are tracked by Drizzle's migrations table.

## 3. Gym (built — Dexie schema v2)

> **As built:** `sets` also stores `workoutId` and `exerciseId` (denormalised) for fast per-exercise history and cascading deletes. Seeded exercises use stable ids derived from their names (`seed-back-squat`), so the same exercise has the same id on every device when sync arrives. Templates, supersets, RPE, distance and body weight are not stored yet.

```sql
exercises (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tracking_type TEXT NOT NULL,   -- 'weight_reps' | 'reps' | 'time' | 'distance_time'
  primary_muscle TEXT,           -- 'chest' | 'back' | 'quads' | ...
  equipment TEXT,                -- 'barbell' | 'dumbbell' | 'machine' | 'bodyweight' | ...
  is_custom INTEGER NOT NULL DEFAULT 0,  -- 0 = seeded library
  notes TEXT,
  archived_at INTEGER,
  created_at, updated_at, deleted_at
)

workouts (
  id TEXT PRIMARY KEY,
  name TEXT,                     -- 'Push A'
  template_id TEXT REFERENCES workout_templates(id),  -- (templates: Phase 1b, optional)
  started_at INTEGER NOT NULL,
  ended_at INTEGER,              -- NULL = in progress
  local_date TEXT NOT NULL,
  notes TEXT,
  body_weight_kg REAL,
  created_at, updated_at, deleted_at
)

workout_exercises (
  id TEXT PRIMARY KEY,
  workout_id TEXT NOT NULL REFERENCES workouts(id),
  exercise_id TEXT NOT NULL REFERENCES exercises(id),
  position REAL NOT NULL,
  superset_group TEXT,           -- same value = superset
  notes TEXT,
  created_at, updated_at, deleted_at
)

sets (
  id TEXT PRIMARY KEY,
  workout_exercise_id TEXT NOT NULL REFERENCES workout_exercises(id),
  position REAL NOT NULL,
  set_type TEXT NOT NULL DEFAULT 'working',  -- 'warmup' | 'working' | 'drop' | 'failure'
  weight_kg REAL, reps INTEGER, duration_s INTEGER, distance_m REAL,
  rpe REAL,                      -- optional 6–10
  completed_at INTEGER,          -- NULL = planned/not done yet
  created_at, updated_at, deleted_at
)
-- INDEX sets(workout_exercise_id), workout_exercises(exercise_id), workouts(started_at)

workout_templates ( id, name, notes, position, created_at, updated_at, deleted_at )
template_exercises ( id, template_id, exercise_id, position, target_sets, target_reps_min,
                     target_reps_max, target_weight_kg, rest_s, created_at, updated_at, deleted_at )
```

**Personal records are derived, not stored.** PRs (heaviest weight, best estimated 1RM, most reps at a weight, best volume) are computed in `features/gym/domain` from `sets`. If this gets slow we add a cache table — but a derived value can never go out of sync. Completing a workout writes `workout_completed` and any `pr_set` events to `activity_log`.

## 4. Tasks & Habits (sketch)

```sql
projects ( id, name, color, icon, status /* active|done|archived */, position, notes, ... )

tasks (
  id, project_id NULL, parent_task_id NULL,   -- subtasks
  title, notes,
  status TEXT,                 -- 'open' | 'done' | 'cancelled'
  priority INTEGER,            -- 0 none … 3 high
  due_date TEXT NULL,          -- local 'YYYY-MM-DD'
  due_time TEXT NULL,          -- local 'HH:mm'
  recurrence TEXT NULL,        -- JSON rule (limited set: daily/weekly(days)/monthly/after-completion)
  recurrence_series_id TEXT NULL,
  completed_at INTEGER NULL, position, created_at, updated_at, deleted_at
)
task_reminders ( id, task_id, remind_at INTEGER, notification_id TEXT, ... )

habits ( id, name, icon, color, schedule TEXT /* JSON: days of week or N per week */,
         target_per_day REAL DEFAULT 1, unit TEXT, archived_at, position, ... )
habit_logs ( id, habit_id, local_date TEXT, value REAL, note, ... )  -- UNIQUE(habit_id, local_date)
```

Recurrence model: completing a recurring task creates the next occurrence (simple, predictable, sync-friendly), rather than materialising infinite instances.

## 5. Food (built: Dexie schema v3; the sketch below is the longer-term design)

> **As built (v1):** six tables.
>
> | Table               | Key fields                                                                                       | Notes                                                                              |
> | ------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
> | `recipes`           | title, course (`main`/`dessert`), servings, prepMinutes, cookMinutes, steps[], notes, archivedAt | Indexed by `title`                                                                 |
> | `ingredients`       | name, key (normalised name), aisle                                                               | One record per distinct ingredient, shared by recipes; aisle guessed from the name |
> | `recipeIngredients` | recipeId, ingredientId, quantity, unit (`g kg ml l tsp tbsp pcs`), note, position                | Replaced (old lines soft-deleted) when a recipe is edited                          |
> | `mealPlanEntries`   | localDate, slot (`lunch`/`dinner`), course, recipeId or title, servings                          | One live entry per date + slot + course                                            |
> | `shoppingItems`     | weekStart, name, checkedAt                                                                       | Items added to a week's list by hand                                               |
> | `shoppingChecks`    | weekStart, itemKey (ingredient id), checkedAt                                                    | Deterministic id `weekStart:itemKey`; the list itself is computed, not stored      |
>
> Not built yet: prices, budgets, purchases, freezer inventory, tags, ratings, images.

```sql
ingredients ( id, name, default_unit, aisle /* 'produce'|'dairy'|… */, typical_price_minor,
              price_unit, currency, ... )
recipes ( id, title, description, servings, prep_min, cook_min, instructions TEXT /* JSON steps */,
          source_url, image_attachment_id, freezable INTEGER, rating, notes, ... )
recipe_ingredients ( id, recipe_id, ingredient_id, quantity REAL, unit, note, position, optional INTEGER )
recipe_tags ( recipe_id, tag )

meal_plan_entries ( id, local_date, slot /* breakfast|lunch|dinner|snack */,
                    recipe_id NULL, freezer_item_id NULL, free_text NULL, servings, position, ... )

shopping_lists ( id, name, week_start TEXT, status /* active|done */, ... )
shopping_list_items ( id, list_id, ingredient_id NULL, name, quantity, unit, aisle,
                      source /* generated|manual */, estimated_price_minor, checked_at, position, ... )

grocery_budgets ( id, period_start TEXT, period /* week|month */, amount_minor, currency, ... )
grocery_purchases ( id, local_date, store, amount_minor, currency, shopping_list_id NULL, note, ... )

freezer_items ( id, name, recipe_id NULL, portions INTEGER, frozen_on TEXT, use_by TEXT,
                location TEXT, consumed_at NULL, ... )
```

Shopping list generation is a pure domain function: meal plan → recipe ingredients × servings → aggregate by ingredient + compatible unit → subtract pantry/freezer (later) → group by aisle.

## 6. Goals & Progress (sketch)

```sql
goals ( id, title, description, area TEXT /* fitness|dance|learning|life|… */,
        type TEXT /* 'milestone' | 'target' | 'streak' */,
        target_value REAL, unit TEXT, start_date TEXT, target_date TEXT,
        status /* active|achieved|paused|abandoned */, achieved_at, position, ... )
goal_milestones ( id, goal_id, title, due_date, completed_at, position, ... )
goal_metrics (                    -- automatic progress from module data
  id, goal_id, source_module, metric_key /* e.g. 'gym.e1rm' */, params TEXT /* JSON: {exerciseId} */, ...
)
goal_checkins ( id, goal_id, occurred_at, value REAL, note, ... )  -- manual progress
```

Each module exposes a small set of named metrics (e.g. `gym.e1rm(exerciseId)`, `tasks.habit_streak(habitId)`, `learning.topics_completed`) through its public API, so Goals never reads module tables directly.

## 7. Breakdance (built: Dexie schema v4; the sketch below was the starting design)

> **As built (v1):** six tables.
>
> | Table                | Key fields                                                                                                   | Notes                                                               |
> | -------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
> | `danceMoves`         | name, branch, description, prerequisiteIds[], position, level (0–5), isCustom, notes, archivedAt             | Starter moves have fixed ids (`bd-…`); indexed by `branch`          |
> | `danceLevelChanges`  | moveId, fromLevel, toLevel, occurredAt                                                                       | One per change, for progress history                                |
> | `dancePractices`     | localDate, durationMinutes, notes                                                                            | Indexed by `localDate`                                              |
> | `dancePracticeMoves` | practiceId, moveId, localDate                                                                                | Replaced (old rows soft-deleted) when a session is edited           |
> | `danceVideos`        | moveId, kind (`attempt`/`reference`), fileId, thumbnailFileId, durationSeconds, sizeBytes, recordedAt, notes | Metadata only                                                       |
> | `mediaFiles`         | blob, mimeType, sizeBytes                                                                                    | Device-only files; **not exported**; emptied when a clip is deleted |
>
> Differences from the sketch: prerequisites are an array on the move rather than a join table, `difficulty`, per-item reps/ratings and `dance_notes` were left out, and files live in `mediaFiles` instead of a shared `attachments` table.

```sql
dance_skills ( id, name, category /* toprock|footwork|freeze|power|transition|blowup */,
               description, difficulty INTEGER, level INTEGER /* 0–5, current self-rating */,
               position, ... )
dance_skill_prerequisites ( skill_id, prerequisite_skill_id )   -- roadmap DAG
dance_practice_sessions ( id, started_at, duration_min, local_date, energy INTEGER, notes, ... )
dance_practice_items ( id, session_id, skill_id, reps, duration_s, rating INTEGER, notes, ... )
dance_skill_level_history ( id, skill_id, level, occurred_at, ... )
dance_videos ( id, skill_id NULL, session_id NULL, attachment_id, kind /* reference|attempt */,
               recorded_at, notes, ... )
dance_notes ( id, skill_id NULL, body, ... )
```

Videos are files on the device; the database only holds references (via `attachments`).

## 8. Daily Learning (built: Dexie schema v5; the sketch below was the starting design)

> **As built (v1):** lessons and questions are **bundled content** in `src/features/learning/content`, not tables. Three progress tables:
>
> | Table                 | Key fields                                                                            | Notes                                                           |
> | --------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
> | `learningCompletions` | topicId, localDate, completedAt, correct, total                                       | One per finished lesson; drives the streak and "today's lesson" |
> | `learningAttempts`    | questionId, topicId, localDate, answeredAt, choice, correct, mode (`lesson`/`review`) | Every answer; accuracy stats                                    |
> | `learningReviews`     | id = questionId, topicId, box (1–5), dueOn, lastAnsweredAt                            | Leitner spaced review; indexed by `dueOn`                       |
>
> Differences from the sketch: content isn't stored in the database at all, reviews are per question (not per topic) and use Leitner boxes rather than SM-2, and there's no separate daily table.

```sql
learning_topics ( id, slug UNIQUE, track /* java|se|… */, title, difficulty, content_md TEXT,
                  content_version INTEGER, position, ... )
learning_questions ( id, topic_id, type /* mcq|predict_output|spot_bug|fill_gap|code */,
                     prompt, code TEXT, options TEXT /* JSON */, answer TEXT, explanation, ... )
learning_daily ( local_date TEXT PRIMARY KEY, topic_id, completed_at NULL )
learning_attempts ( id, question_id, answered_at, response TEXT, correct INTEGER, ... )
learning_reviews ( topic_id PRIMARY KEY, ease REAL, interval_days INTEGER,
                   next_review_on TEXT, ... )        -- spaced repetition (SM-2 style)
```

Content tables are **seeded/updated from bundled content packs** (versioned), separate from user progress tables, so content updates never overwrite progress.

## 9. Migrations & safety

- Schema versions are declared with Dexie `db.version(n).stores({...})`, plus `.upgrade()` for data transforms. Old versions stay in the code forever.
- Dexie runs upgrades in a transaction when the database opens.
- Every upgrade has a test that seeds the previous version (in `fake-indexeddb`) and opens it with the new one.
- Destructive changes (removing or renaming fields) are done in two steps across releases.
- Booleans are stored as `0/1` numbers when indexed, because IndexedDB can't index booleans.
