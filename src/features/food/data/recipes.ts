import {
  newRecordBase,
  type Course,
  type IngredientRecord,
  type PersonalOsDb,
  type RecipeIngredientRecord,
  type RecipeRecord,
  type Unit,
} from '@/core/db';
import { guessAisle, ingredientKey, tidyIngredientName } from '../domain';

const notDeleted = <T extends { deletedAt: number | null }>(record: T) => record.deletedAt === null;

export interface RecipeIngredientInput {
  name: string;
  quantity: number | null;
  unit: Unit | null;
  note: string | null;
}

export interface RecipeInput {
  title: string;
  course: Course;
  servings: number;
  prepMinutes: number | null;
  cookMinutes: number | null;
  steps: string[];
  notes: string | null;
  ingredients: RecipeIngredientInput[];
}

export class RecipeValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RecipeValidationError';
  }
}

function validate(input: RecipeInput) {
  if (!input.title.trim()) throw new RecipeValidationError('Give the recipe a name.');
  if (!Number.isFinite(input.servings) || input.servings < 1) {
    throw new RecipeValidationError('Servings must be at least 1.');
  }
}

/**
 * Finds an ingredient by name (case- and space-insensitive) or creates it,
 * guessing its supermarket section from the name.
 */
export async function findOrCreateIngredient(
  database: PersonalOsDb,
  name: string,
): Promise<IngredientRecord> {
  const key = ingredientKey(name);
  if (!key) throw new RecipeValidationError('Ingredient name is empty.');
  const existing = await database.ingredients.where('key').equals(key).filter(notDeleted).first();
  if (existing) return existing;
  const record: IngredientRecord = {
    ...newRecordBase(),
    name: tidyIngredientName(name),
    key,
    aisle: guessAisle(name),
  };
  await database.ingredients.add(record);
  return record;
}

/** Ingredient names for autocomplete, sorted A–Z. */
export async function listIngredientNames(database: PersonalOsDb): Promise<string[]> {
  const all = await database.ingredients.filter(notDeleted).toArray();
  return all.map((ingredient) => ingredient.name).sort((a, b) => a.localeCompare(b, 'en-GB'));
}

async function writeIngredientLines(
  database: PersonalOsDb,
  recipeId: string,
  lines: RecipeIngredientInput[],
) {
  let position = 1;
  for (const line of lines) {
    if (!line.name.trim()) continue;
    const ingredient = await findOrCreateIngredient(database, line.name);
    const record: RecipeIngredientRecord = {
      ...newRecordBase(),
      recipeId,
      ingredientId: ingredient.id,
      quantity: line.quantity !== null && line.quantity > 0 ? line.quantity : null,
      unit: line.quantity !== null && line.quantity > 0 ? (line.unit ?? 'pcs') : null,
      note: line.note?.trim() || null,
      position: position++,
    };
    await database.recipeIngredients.add(record);
  }
}

function cleanSteps(steps: string[]): string[] {
  return steps.map((step) => step.trim()).filter(Boolean);
}

export async function createRecipe(
  database: PersonalOsDb,
  input: RecipeInput,
): Promise<RecipeRecord> {
  validate(input);
  return database.transaction(
    'rw',
    [database.recipes, database.recipeIngredients, database.ingredients],
    async () => {
      const recipe: RecipeRecord = {
        ...newRecordBase(),
        title: input.title.trim(),
        course: input.course,
        servings: Math.round(input.servings),
        prepMinutes: input.prepMinutes,
        cookMinutes: input.cookMinutes,
        steps: cleanSteps(input.steps),
        notes: input.notes?.trim() || null,
        archivedAt: null,
      };
      await database.recipes.add(recipe);
      await writeIngredientLines(database, recipe.id, input.ingredients);
      return recipe;
    },
  );
}

/** Updates a recipe. Its ingredient lines are replaced (old lines are soft-deleted). */
export async function updateRecipe(database: PersonalOsDb, id: string, input: RecipeInput) {
  validate(input);
  const now = Date.now();
  await database.transaction(
    'rw',
    [database.recipes, database.recipeIngredients, database.ingredients],
    async () => {
      await database.recipes.update(id, {
        title: input.title.trim(),
        course: input.course,
        servings: Math.round(input.servings),
        prepMinutes: input.prepMinutes,
        cookMinutes: input.cookMinutes,
        steps: cleanSteps(input.steps),
        notes: input.notes?.trim() || null,
        updatedAt: now,
      });
      await database.recipeIngredients
        .where('recipeId')
        .equals(id)
        .filter(notDeleted)
        .modify({ deletedAt: now, updatedAt: now });
      await writeIngredientLines(database, id, input.ingredients);
    },
  );
}

/** Hides a recipe from the recipe book and picker. Meals already planned keep it. */
export async function archiveRecipe(database: PersonalOsDb, id: string) {
  const now = Date.now();
  await database.recipes.update(id, { archivedAt: now, updatedAt: now });
}

/** Recipes in the book (not archived), sorted by title. */
export async function listRecipes(database: PersonalOsDb): Promise<RecipeRecord[]> {
  const all = await database.recipes.orderBy('title').toArray();
  return all.filter((recipe) => recipe.deletedAt === null && recipe.archivedAt === null);
}

export interface RecipeIngredientLine {
  line: RecipeIngredientRecord;
  ingredient: IngredientRecord;
}

export interface RecipeDetail {
  recipe: RecipeRecord;
  ingredients: RecipeIngredientLine[];
}

export async function loadRecipeDetail(
  database: PersonalOsDb,
  id: string,
): Promise<RecipeDetail | null> {
  const recipe = await database.recipes.get(id);
  if (!recipe || recipe.deletedAt !== null) return null;
  const lines = (
    await database.recipeIngredients.where('recipeId').equals(id).filter(notDeleted).toArray()
  ).sort((a, b) => a.position - b.position);
  const ingredients = await database.ingredients.bulkGet(lines.map((line) => line.ingredientId));
  return {
    recipe,
    ingredients: lines.flatMap((line, index) => {
      const ingredient = ingredients[index];
      return ingredient ? [{ line, ingredient }] : [];
    }),
  };
}
