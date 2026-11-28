import type { LocalDate } from '@/core/lib/dates';
import type { BaseRecord } from './types';

/*
 * Food (meal prep) record types. Like the gym types, they live in core/db because
 * the Dexie schema is global; the food feature owns all logic that reads and
 * writes them (src/features/food/data).
 */

export const COURSES = ['main', 'dessert'] as const;
export type Course = (typeof COURSES)[number];

export const MEAL_SLOTS = ['lunch', 'dinner'] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

/** Units for recipe ingredients. `pcs` counts whole items (2 onions). */
export const UNITS = ['g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'pcs'] as const;
export type Unit = (typeof UNITS)[number];

/** Supermarket sections, in the order a shopping list shows them. */
export const AISLES = [
  'produce',
  'meat_fish',
  'dairy_eggs',
  'bakery',
  'pantry',
  'spices',
  'frozen',
  'drinks',
  'other',
] as const;
export type Aisle = (typeof AISLES)[number];

/** A recipe in your recipe book. */
export interface RecipeRecord extends BaseRecord {
  title: string;
  course: Course;
  /** How many servings the ingredient amounts make. */
  servings: number;
  prepMinutes: number | null;
  cookMinutes: number | null;
  /** Method, one step per entry. */
  steps: string[];
  notes: string | null;
  archivedAt: number | null;
}

/** A distinct ingredient ("chicken breast"), shared by all recipes that use it. */
export interface IngredientRecord extends BaseRecord {
  name: string;
  /** Normalised name used to find duplicates: trimmed, lower-case, single spaces. */
  key: string;
  aisle: Aisle;
}

/** One ingredient line in a recipe: "500 g chicken breast, diced". */
export interface RecipeIngredientRecord extends BaseRecord {
  recipeId: string;
  ingredientId: string;
  /** null = no amount ("salt, to taste"). */
  quantity: number | null;
  unit: Unit | null;
  note: string | null;
  position: number;
}

/** What is planned for one course of one meal on one day. */
export interface MealPlanEntryRecord extends BaseRecord {
  localDate: LocalDate;
  slot: MealSlot;
  course: Course;
  /** The planned recipe, or null for a free-text meal ("Eating out"). */
  recipeId: string | null;
  /** Free-text meal name when there is no recipe. */
  title: string | null;
  servings: number;
}

/** An item added to a week's shopping list by hand ("Kitchen roll"). */
export interface ShoppingItemRecord extends BaseRecord {
  /** First day of the week this list belongs to. */
  weekStart: LocalDate;
  name: string;
  checkedAt: number | null;
}

/**
 * Tick state of a generated shopping list line. The id is deterministic
 * (`weekStart:itemKey`), so ticking the same line again updates one record.
 */
export interface ShoppingCheckRecord extends BaseRecord {
  weekStart: LocalDate;
  itemKey: string;
  checkedAt: number | null;
}
