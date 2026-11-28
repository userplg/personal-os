import {
  newRecordBase,
  type IngredientRecord,
  type PersonalOsDb,
  type RecipeIngredientRecord,
  type ShoppingItemRecord,
} from '@/core/db';
import type { LocalDate } from '@/core/lib/dates';
import {
  buildShoppingList,
  scaleQuantity,
  type PlannedIngredient,
  type ShoppingListLine,
  type ShoppingListSection,
} from '../domain';
import { loadWeekPlan } from './plan';

/*
 * The shopping list is not stored: it is worked out from the week's plan every
 * time, so it always matches the plan. Only tick state and hand-added items are saved.
 */

const notDeleted = <T extends { deletedAt: number | null }>(record: T) => record.deletedAt === null;

function checkId(weekStart: LocalDate, itemKey: string): string {
  return `${weekStart}:${itemKey}`;
}

/** A generated line with its tick state. */
export interface CheckedShoppingLine extends ShoppingListLine {
  checked: boolean;
}

export interface CheckedShoppingSection {
  aisle: ShoppingListSection['aisle'];
  lines: CheckedShoppingLine[];
}

export interface ShoppingList {
  weekStart: LocalDate;
  sections: CheckedShoppingSection[];
  manualItems: ShoppingItemRecord[];
  total: number;
  checkedCount: number;
}

/** Builds the week's shopping list from its meal plan, with tick state applied. */
export async function loadShoppingList(
  database: PersonalOsDb,
  weekStart: LocalDate,
): Promise<ShoppingList> {
  const plan = await loadWeekPlan(database, weekStart);
  const planned: PlannedIngredient[] = [];

  const recipeMeals = [...plan.meals.values()].filter((meal) => meal.recipe !== null);
  const recipeIds = [...new Set(recipeMeals.map((meal) => meal.recipe!.id))];
  const allLines = recipeIds.length
    ? await database.recipeIngredients
        .where('recipeId')
        .anyOf(recipeIds)
        .filter(notDeleted)
        .toArray()
    : [];
  const linesByRecipe = new Map<string, RecipeIngredientRecord[]>();
  for (const line of allLines) {
    linesByRecipe.set(line.recipeId, [...(linesByRecipe.get(line.recipeId) ?? []), line]);
  }
  const ingredients = await database.ingredients.bulkGet([
    ...new Set(allLines.map((l) => l.ingredientId)),
  ]);
  const ingredientById = new Map(
    ingredients.filter((i): i is IngredientRecord => i !== undefined).map((i) => [i.id, i]),
  );

  for (const meal of recipeMeals) {
    const recipe = meal.recipe!;
    for (const line of linesByRecipe.get(recipe.id) ?? []) {
      const ingredient = ingredientById.get(line.ingredientId);
      if (!ingredient) continue;
      planned.push({
        ingredientId: ingredient.id,
        name: ingredient.name,
        aisle: ingredient.aisle,
        quantity: scaleQuantity(line.quantity, recipe.servings, meal.entry.servings),
        unit: line.unit,
        recipeTitle: recipe.title,
      });
    }
  }

  const [checks, manualItems] = await Promise.all([
    database.shoppingChecks.where('weekStart').equals(weekStart).filter(notDeleted).toArray(),
    database.shoppingItems.where('weekStart').equals(weekStart).filter(notDeleted).toArray(),
  ]);
  const checked = new Set(checks.filter((c) => c.checkedAt !== null).map((c) => c.itemKey));

  const sections = buildShoppingList(planned).map((section) => ({
    ...section,
    lines: section.lines.map((line) => ({ ...line, checked: checked.has(line.key) })),
  }));
  manualItems.sort((a, b) => a.createdAt - b.createdAt);

  const generated = sections.flatMap((s) => s.lines);
  return {
    weekStart,
    sections,
    manualItems,
    total: generated.length + manualItems.length,
    checkedCount:
      generated.filter((line) => line.checked).length +
      manualItems.filter((item) => item.checkedAt !== null).length,
  };
}

/** Ticks or unticks a generated line. */
export async function toggleShoppingLine(
  database: PersonalOsDb,
  weekStart: LocalDate,
  itemKey: string,
): Promise<void> {
  const id = checkId(weekStart, itemKey);
  const now = Date.now();
  await database.transaction('rw', database.shoppingChecks, async () => {
    const existing = await database.shoppingChecks.get(id);
    if (existing) {
      await database.shoppingChecks.update(id, {
        checkedAt: existing.checkedAt === null || existing.deletedAt !== null ? now : null,
        deletedAt: null,
        updatedAt: now,
      });
    } else {
      await database.shoppingChecks.add({
        ...newRecordBase(now),
        id,
        weekStart,
        itemKey,
        checkedAt: now,
      });
    }
  });
}

export async function addShoppingItem(database: PersonalOsDb, weekStart: LocalDate, name: string) {
  const trimmed = name.trim();
  if (!trimmed) return;
  await database.shoppingItems.add({
    ...newRecordBase(),
    weekStart,
    name: trimmed,
    checkedAt: null,
  });
}

export async function toggleShoppingItem(database: PersonalOsDb, id: string) {
  const item = await database.shoppingItems.get(id);
  if (!item) return;
  const now = Date.now();
  await database.shoppingItems.update(id, {
    checkedAt: item.checkedAt === null ? now : null,
    updatedAt: now,
  });
}

export async function deleteShoppingItem(database: PersonalOsDb, id: string) {
  const now = Date.now();
  await database.shoppingItems.update(id, { deletedAt: now, updatedAt: now });
}

/** Unticks everything on a week's list (both generated lines and hand-added items). */
export async function resetShoppingTicks(database: PersonalOsDb, weekStart: LocalDate) {
  const now = Date.now();
  await database.transaction('rw', database.shoppingChecks, database.shoppingItems, async () => {
    await database.shoppingChecks
      .where('weekStart')
      .equals(weekStart)
      .modify({ checkedAt: null, updatedAt: now });
    await database.shoppingItems
      .where('weekStart')
      .equals(weekStart)
      .modify({ checkedAt: null, updatedAt: now });
  });
}
