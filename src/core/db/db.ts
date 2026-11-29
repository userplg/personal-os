import Dexie, { type Table } from 'dexie';
import type {
  ExerciseRecord,
  WorkoutExerciseRecord,
  WorkoutRecord,
  WorkoutSetRecord,
} from './gymTypes';
import type {
  IngredientRecord,
  MealPlanEntryRecord,
  RecipeIngredientRecord,
  RecipeRecord,
  ShoppingCheckRecord,
  ShoppingItemRecord,
} from './foodTypes';
import type {
  DanceLevelChangeRecord,
  DanceMoveRecord,
  DancePracticeMoveRecord,
  DancePracticeRecord,
  DanceVideoRecord,
  MediaFileRecord,
} from './danceTypes';
import type {
  LearningAttemptRecord,
  LearningCompletionRecord,
  LearningReviewRecord,
} from './learningTypes';
import type { ActivityRecord, SettingRecord } from './types';

export const DB_NAME = 'personal-os';

/**
 * The on-device database (IndexedDB via Dexie) — the app's source of truth.
 *
 * Schema rules:
 * - Never edit or delete an existing version block. Add a new `this.version(n)`
 *   listing only the new or changed tables (and an `.upgrade()` for data changes).
 * - Only indexed fields are listed in `stores`; other fields are stored as-is.
 * - Every upgrade gets a test in core.test.ts.
 */
export class PersonalOsDb extends Dexie {
  settings!: Table<SettingRecord, string>;
  activityLog!: Table<ActivityRecord, string>;
  exercises!: Table<ExerciseRecord, string>;
  workouts!: Table<WorkoutRecord, string>;
  workoutExercises!: Table<WorkoutExerciseRecord, string>;
  sets!: Table<WorkoutSetRecord, string>;
  recipes!: Table<RecipeRecord, string>;
  ingredients!: Table<IngredientRecord, string>;
  recipeIngredients!: Table<RecipeIngredientRecord, string>;
  mealPlanEntries!: Table<MealPlanEntryRecord, string>;
  shoppingItems!: Table<ShoppingItemRecord, string>;
  shoppingChecks!: Table<ShoppingCheckRecord, string>;
  danceMoves!: Table<DanceMoveRecord, string>;
  danceLevelChanges!: Table<DanceLevelChangeRecord, string>;
  dancePractices!: Table<DancePracticeRecord, string>;
  dancePracticeMoves!: Table<DancePracticeMoveRecord, string>;
  danceVideos!: Table<DanceVideoRecord, string>;
  mediaFiles!: Table<MediaFileRecord, string>;
  learningCompletions!: Table<LearningCompletionRecord, string>;
  learningAttempts!: Table<LearningAttemptRecord, string>;
  learningReviews!: Table<LearningReviewRecord, string>;

  constructor(name: string = DB_NAME) {
    super(name);

    // v1 — Phase 0 foundations.
    this.version(1).stores({
      settings: 'key',
      activityLog: 'id, [module+kind], occurredAt, localDate',
    });

    // v2 — Gym Logger.
    this.version(2).stores({
      exercises: 'id, name',
      workouts: 'id, startedAt',
      workoutExercises: 'id, workoutId, exerciseId',
      sets: 'id, workoutExerciseId, workoutId, exerciseId',
    });

    // v3 — Food: recipes, meal plan, shopping list.
    this.version(3).stores({
      recipes: 'id, title',
      ingredients: 'id, key',
      recipeIngredients: 'id, recipeId, ingredientId',
      mealPlanEntries: 'id, localDate',
      shoppingItems: 'id, weekStart',
      shoppingChecks: 'id, weekStart',
    });

    // v4 — Breakdance: skill tree, practice log, videos; device-only media files.
    this.version(4).stores({
      danceMoves: 'id, branch',
      danceLevelChanges: 'id, moveId, occurredAt',
      dancePractices: 'id, localDate',
      dancePracticeMoves: 'id, practiceId, moveId',
      danceVideos: 'id, moveId',
      mediaFiles: 'id',
    });

    // v5 — Daily Learning progress (the lessons themselves are bundled content).
    this.version(5).stores({
      learningCompletions: 'id, topicId, localDate',
      learningAttempts: 'id, questionId, localDate',
      learningReviews: 'id, dueOn',
    });
  }
}

/** The shared database instance used by the app. Tests create their own instances. */
export const db = new PersonalOsDb();
