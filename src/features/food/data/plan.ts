import {
  newRecordBase,
  type Course,
  type MealPlanEntryRecord,
  type MealSlot,
  type PersonalOsDb,
  type RecipeRecord,
} from '@/core/db';
import type { LocalDate } from '@/core/lib/dates';
import { weekDates } from '../domain';

const notDeleted = <T extends { deletedAt: number | null }>(record: T) => record.deletedAt === null;

export interface MealChoice {
  /** A recipe, or… */
  recipeId: string | null;
  /** …a free-text meal ("Eating out"). */
  title: string | null;
  servings: number;
}

/** The live entry for one course of one meal on one day, if any. */
async function findEntry(
  database: PersonalOsDb,
  localDate: LocalDate,
  slot: MealSlot,
  course: Course,
): Promise<MealPlanEntryRecord | undefined> {
  return database.mealPlanEntries
    .where('localDate')
    .equals(localDate)
    .filter((entry) => entry.deletedAt === null && entry.slot === slot && entry.course === course)
    .first();
}

/**
 * Plans the same meal for one course on one or more days (e.g. the same prepped
 * lunch Monday to Friday). Replaces whatever was planned there before.
 */
export async function planMeal(
  database: PersonalOsDb,
  dates: readonly LocalDate[],
  slot: MealSlot,
  course: Course,
  choice: MealChoice,
): Promise<void> {
  const title = choice.title?.trim() || null;
  if (!choice.recipeId && !title) throw new Error('Choose a recipe or type a meal.');
  const servings = Math.max(1, Math.round(choice.servings));
  const now = Date.now();

  await database.transaction('rw', database.mealPlanEntries, async () => {
    for (const localDate of new Set(dates)) {
      const existing = await findEntry(database, localDate, slot, course);
      if (existing) {
        await database.mealPlanEntries.update(existing.id, {
          recipeId: choice.recipeId,
          title: choice.recipeId ? null : title,
          servings,
          updatedAt: now,
        });
      } else {
        await database.mealPlanEntries.add({
          ...newRecordBase(now),
          localDate,
          slot,
          course,
          recipeId: choice.recipeId,
          title: choice.recipeId ? null : title,
          servings,
        });
      }
    }
  });
}

/** Removes the planned meal for one course on one day. */
export async function clearMeal(
  database: PersonalOsDb,
  localDate: LocalDate,
  slot: MealSlot,
  course: Course,
): Promise<void> {
  const existing = await findEntry(database, localDate, slot, course);
  if (!existing) return;
  const now = Date.now();
  await database.mealPlanEntries.update(existing.id, { deletedAt: now, updatedAt: now });
}

export interface PlannedMeal {
  entry: MealPlanEntryRecord;
  /** Present when the meal is a recipe (even if the recipe was later archived). */
  recipe: RecipeRecord | null;
  /** What to show: the recipe title or the free text. */
  label: string;
}

export interface WeekPlan {
  weekStart: LocalDate;
  days: LocalDate[];
  /** Keyed by `${localDate}|${slot}|${course}`. */
  meals: Map<string, PlannedMeal>;
}

export function mealKey(localDate: LocalDate, slot: MealSlot, course: Course): string {
  return `${localDate}|${slot}|${course}`;
}

/** Everything planned for the 7 days starting `weekStart`. */
export async function loadWeekPlan(
  database: PersonalOsDb,
  weekStart: LocalDate,
): Promise<WeekPlan> {
  const days = weekDates(weekStart);
  const entries = await database.mealPlanEntries
    .where('localDate')
    .between(days[0]!, days[6]!, true, true)
    .filter(notDeleted)
    .toArray();
  const recipeIds = [...new Set(entries.map((e) => e.recipeId).filter((id): id is string => !!id))];
  const recipes = await database.recipes.bulkGet(recipeIds);
  const recipeById = new Map(
    recipes
      .filter((r): r is RecipeRecord => r !== undefined && r.deletedAt === null)
      .map((r) => [r.id, r]),
  );

  const meals = new Map<string, PlannedMeal>();
  for (const entry of entries) {
    const recipe = entry.recipeId ? (recipeById.get(entry.recipeId) ?? null) : null;
    if (entry.recipeId && !recipe) continue; // recipe deleted entirely
    meals.set(mealKey(entry.localDate, entry.slot, entry.course), {
      entry,
      recipe,
      label: recipe?.title ?? entry.title ?? '',
    });
  }
  return { weekStart, days, meals };
}
