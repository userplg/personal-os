import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/core/db';
import type { LocalDate } from '@/core/lib/dates';
import { loadWeekPlan } from './plan';
import { listIngredientNames, listRecipes, loadRecipeDetail } from './recipes';
import { loadShoppingList } from './shopping';

/*
 * Live queries: components re-render automatically whenever the data changes.
 * `undefined` means "still loading"; `null` means "not found".
 */

export function useRecipes() {
  return useLiveQuery(() => listRecipes(db), []);
}

export function useRecipeDetail(recipeId: string | undefined) {
  return useLiveQuery(async () => (recipeId ? loadRecipeDetail(db, recipeId) : null), [recipeId]);
}

export function useIngredientNames() {
  return useLiveQuery(() => listIngredientNames(db), [], []);
}

export function useWeekPlan(weekStart: LocalDate) {
  return useLiveQuery(() => loadWeekPlan(db, weekStart), [weekStart]);
}

export function useShoppingList(weekStart: LocalDate) {
  return useLiveQuery(() => loadShoppingList(db, weekStart), [weekStart]);
}
