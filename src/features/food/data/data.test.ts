import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PersonalOsDb } from '@/core/db';
import { newId } from '@/core/lib/ids';
import { createTestDb } from '@/test/testDb';
import { clearMeal, loadWeekPlan, mealKey, planMeal } from './plan';
import {
  archiveRecipe,
  createRecipe,
  findOrCreateIngredient,
  listRecipes,
  loadRecipeDetail,
  RecipeValidationError,
  updateRecipe,
  type RecipeInput,
} from './recipes';
import {
  addShoppingItem,
  deleteShoppingItem,
  loadShoppingList,
  resetShoppingTicks,
  toggleShoppingItem,
  toggleShoppingLine,
} from './shopping';

const WEEK = '2026-11-23'; // a Monday
const MON = '2026-11-23';
const TUE = '2026-11-24';
const WED = '2026-11-25';

let database: PersonalOsDb;

beforeEach(async () => {
  database = createTestDb();
  await database.open();
});

afterEach(async () => {
  await database.delete();
});

function curry(overrides: Partial<RecipeInput> = {}): RecipeInput {
  return {
    title: 'Chicken curry',
    course: 'main',
    servings: 4,
    prepMinutes: 15,
    cookMinutes: 30,
    steps: ['Fry the onion', '  ', 'Add chicken and simmer'],
    notes: null,
    ingredients: [
      { name: 'Chicken breast', quantity: 800, unit: 'g', note: 'diced' },
      { name: 'onion', quantity: 2, unit: 'pcs', note: null },
      { name: 'Salt', quantity: null, unit: null, note: 'to taste' },
      { name: '   ', quantity: 1, unit: 'g', note: null },
    ],
    ...overrides,
  };
}

describe('database upgrade', () => {
  it('upgrades a v2 database to v3 and keeps gym data', async () => {
    const name = `upgrade-${newId()}`;
    const v2 = new Dexie(name);
    v2.version(1).stores({
      settings: 'key',
      activityLog: 'id, [module+kind], occurredAt, localDate',
    });
    v2.version(2).stores({
      exercises: 'id, name',
      workouts: 'id, startedAt',
      workoutExercises: 'id, workoutId, exerciseId',
      sets: 'id, workoutExerciseId, workoutId, exerciseId',
    });
    await v2.table('workouts').put({ id: 'w1', name: 'Legs', startedAt: 1, deletedAt: null });
    v2.close();

    const upgraded = new PersonalOsDb(name);
    await upgraded.open();
    expect(upgraded.verno).toBe(4);
    expect(await upgraded.workouts.get('w1')).toMatchObject({ name: 'Legs' });
    expect(await upgraded.recipes.count()).toBe(0);
    await upgraded.delete();
  });
});

describe('recipes', () => {
  it('creates a recipe with tidy ingredients and steps', async () => {
    const recipe = await createRecipe(database, curry());
    const detail = await loadRecipeDetail(database, recipe.id);

    expect(detail!.recipe.steps).toEqual(['Fry the onion', 'Add chicken and simmer']);
    expect(
      detail!.ingredients.map((i) => [i.ingredient.name, i.line.quantity, i.line.unit]),
    ).toEqual([
      ['Chicken breast', 800, 'g'],
      ['Onion', 2, 'pcs'],
      ['Salt', null, null],
    ]);
    expect(detail!.ingredients[0]!.ingredient.aisle).toBe('meat_fish');
    expect(detail!.ingredients[1]!.ingredient.aisle).toBe('produce');
  });

  it('reuses ingredients regardless of case and spacing', async () => {
    const a = await findOrCreateIngredient(database, 'Chicken  breast');
    const b = await findOrCreateIngredient(database, ' chicken breast ');
    expect(b.id).toBe(a.id);
    expect(await database.ingredients.count()).toBe(1);
  });

  it('validates the title and servings', async () => {
    await expect(createRecipe(database, curry({ title: '  ' }))).rejects.toBeInstanceOf(
      RecipeValidationError,
    );
    await expect(createRecipe(database, curry({ servings: 0 }))).rejects.toBeInstanceOf(
      RecipeValidationError,
    );
  });

  it('updates a recipe and replaces its ingredient lines', async () => {
    const recipe = await createRecipe(database, curry());
    await updateRecipe(
      database,
      recipe.id,
      curry({
        title: 'Lamb curry',
        ingredients: [{ name: 'Lamb', quantity: 500, unit: 'g', note: null }],
      }),
    );
    const detail = await loadRecipeDetail(database, recipe.id);
    expect(detail!.recipe.title).toBe('Lamb curry');
    expect(detail!.ingredients.map((i) => i.ingredient.name)).toEqual(['Lamb']);
  });

  it('archived recipes leave the book but stay in plans', async () => {
    const recipe = await createRecipe(database, curry());
    await planMeal(database, [MON], 'lunch', 'main', {
      recipeId: recipe.id,
      title: null,
      servings: 1,
    });
    await archiveRecipe(database, recipe.id);

    expect(await listRecipes(database)).toHaveLength(0);
    const plan = await loadWeekPlan(database, WEEK);
    expect(plan.meals.get(mealKey(MON, 'lunch', 'main'))?.label).toBe('Chicken curry');
  });
});

describe('meal plan', () => {
  it('plans the same meal on several days and replaces existing ones', async () => {
    const recipe = await createRecipe(database, curry());
    await planMeal(database, [MON], 'lunch', 'main', {
      recipeId: null,
      title: 'Eating out',
      servings: 1,
    });
    await planMeal(database, [MON, TUE, WED, TUE], 'lunch', 'main', {
      recipeId: recipe.id,
      title: null,
      servings: 1,
    });

    const plan = await loadWeekPlan(database, WEEK);
    expect(plan.days).toHaveLength(7);
    expect(plan.meals.size).toBe(3);
    expect(plan.meals.get(mealKey(MON, 'lunch', 'main'))).toMatchObject({
      label: 'Chicken curry',
      entry: { title: null, servings: 1 },
    });
    expect(await database.mealPlanEntries.count()).toBe(3);
  });

  it('supports free-text meals, separate courses and clearing', async () => {
    await planMeal(database, [MON], 'dinner', 'main', {
      recipeId: null,
      title: ' Eating out ',
      servings: 1,
    });
    await planMeal(database, [MON], 'dinner', 'dessert', {
      recipeId: null,
      title: 'Ice cream',
      servings: 1,
    });
    let plan = await loadWeekPlan(database, WEEK);
    expect(plan.meals.get(mealKey(MON, 'dinner', 'main'))?.label).toBe('Eating out');
    expect(plan.meals.get(mealKey(MON, 'dinner', 'dessert'))?.label).toBe('Ice cream');

    await clearMeal(database, MON, 'dinner', 'main');
    plan = await loadWeekPlan(database, WEEK);
    expect(plan.meals.has(mealKey(MON, 'dinner', 'main'))).toBe(false);
    expect(plan.meals.size).toBe(1);
  });

  it('rejects an empty choice and ignores other weeks', async () => {
    await expect(
      planMeal(database, [MON], 'lunch', 'main', { recipeId: null, title: ' ', servings: 1 }),
    ).rejects.toThrow();
    await planMeal(database, ['2026-11-30'], 'lunch', 'main', {
      recipeId: null,
      title: 'Soup',
      servings: 1,
    });
    expect((await loadWeekPlan(database, WEEK)).meals.size).toBe(0);
  });
});

describe('shopping list', () => {
  it('is generated from the plan, scaled to planned servings and combined', async () => {
    const curryRecipe = await createRecipe(database, curry()); // serves 4
    const fajitas = await createRecipe(
      database,
      curry({
        title: 'Fajitas',
        servings: 2,
        ingredients: [
          { name: 'chicken breast', quantity: 300, unit: 'g', note: null },
          { name: 'Wraps', quantity: 4, unit: 'pcs', note: null },
        ],
      }),
    );
    // Curry for lunch Mon–Wed (1 serving each = 3/4 of the recipe), fajitas on Monday (2 servings).
    await planMeal(database, [MON, TUE, WED], 'lunch', 'main', {
      recipeId: curryRecipe.id,
      title: null,
      servings: 1,
    });
    await planMeal(database, [MON], 'dinner', 'main', {
      recipeId: fajitas.id,
      title: null,
      servings: 2,
    });
    await planMeal(database, [TUE], 'dinner', 'main', {
      recipeId: null,
      title: 'Eating out',
      servings: 1,
    });

    const list = await loadShoppingList(database, WEEK);
    const lines = Object.fromEntries(list.sections.flatMap((s) => s.lines).map((l) => [l.name, l]));

    // Chicken: 3 × 200 g (curry) + 300 g (fajitas) = 900 g
    expect(lines['Chicken breast']).toMatchObject({
      amountText: '900 g',
      recipes: ['Chicken curry', 'Fajitas'],
    });
    expect(lines['Onion']!.amountText).toBe('1.5'); // 3 × 0.5
    expect(lines['Wraps']!.amountText).toBe('4');
    expect(lines['Salt']).toMatchObject({ amountText: '', includesUnmeasured: true });
    expect(list.sections.map((s) => s.aisle)).toEqual(['produce', 'meat_fish', 'bakery', 'spices']);
    expect(list.total).toBe(4);
    expect(list.checkedCount).toBe(0);
  });

  it('remembers ticks and hand-added items per week', async () => {
    const recipe = await createRecipe(database, curry());
    await planMeal(database, [MON], 'lunch', 'main', {
      recipeId: recipe.id,
      title: null,
      servings: 1,
    });
    let list = await loadShoppingList(database, WEEK);
    const onion = list.sections.flatMap((s) => s.lines).find((l) => l.name === 'Onion')!;

    await toggleShoppingLine(database, WEEK, onion.key);
    await addShoppingItem(database, WEEK, '  Kitchen roll ');
    await addShoppingItem(database, WEEK, '   ');
    list = await loadShoppingList(database, WEEK);
    expect(list.sections.flatMap((s) => s.lines).find((l) => l.name === 'Onion')!.checked).toBe(
      true,
    );
    expect(list.manualItems.map((i) => i.name)).toEqual(['Kitchen roll']);
    expect(list.checkedCount).toBe(1);
    expect(list.total).toBe(4);

    await toggleShoppingItem(database, list.manualItems[0]!.id);
    await toggleShoppingLine(database, WEEK, onion.key); // untick
    list = await loadShoppingList(database, WEEK);
    expect(list.checkedCount).toBe(1); // only the kitchen roll

    await resetShoppingTicks(database, WEEK);
    list = await loadShoppingList(database, WEEK);
    expect(list.checkedCount).toBe(0);

    await deleteShoppingItem(database, list.manualItems[0]!.id);
    list = await loadShoppingList(database, WEEK);
    expect(list.manualItems).toHaveLength(0);

    // Another week has its own list.
    expect((await loadShoppingList(database, '2026-11-30')).total).toBe(0);
  });
});
