import { AISLE_ORDER, type Aisle } from './aisles';
import { sumAmounts, type Unit } from './units';

/** One ingredient line from a planned meal, already scaled to the planned servings. */
export interface PlannedIngredient {
  ingredientId: string;
  name: string;
  aisle: Aisle;
  quantity: number | null;
  unit: Unit | null;
  recipeTitle: string;
}

export interface ShoppingListLine {
  /** Stable key for tick state: the ingredient id. */
  key: string;
  name: string;
  aisle: Aisle;
  /** "500 g + 2 tbsp"; empty when no recipe gives an amount. */
  amountText: string;
  /** True when at least one recipe uses it without an amount ("to taste"). */
  includesUnmeasured: boolean;
  /** Recipes that need it, without duplicates. */
  recipes: string[];
}

export interface ShoppingListSection {
  aisle: Aisle;
  lines: ShoppingListLine[];
}

/**
 * Combines every planned ingredient into one line per ingredient, adding up
 * amounts within each unit family, then groups the lines by supermarket section.
 */
export function buildShoppingList(
  ingredients: readonly PlannedIngredient[],
): ShoppingListSection[] {
  const byIngredient = new Map<
    string,
    { line: Omit<ShoppingListLine, 'amountText'>; amounts: { quantity: number; unit: Unit }[] }
  >();

  for (const item of ingredients) {
    const entry = byIngredient.get(item.ingredientId) ?? {
      line: {
        key: item.ingredientId,
        name: item.name,
        aisle: item.aisle,
        includesUnmeasured: false,
        recipes: [],
      },
      amounts: [],
    };
    if (item.quantity !== null && item.quantity > 0) {
      entry.amounts.push({ quantity: item.quantity, unit: item.unit ?? 'pcs' });
    } else {
      entry.line.includesUnmeasured = true;
    }
    if (!entry.line.recipes.includes(item.recipeTitle)) entry.line.recipes.push(item.recipeTitle);
    byIngredient.set(item.ingredientId, entry);
  }

  const lines: ShoppingListLine[] = [...byIngredient.values()].map(({ line, amounts }) => ({
    ...line,
    amountText: sumAmounts(amounts),
  }));

  return AISLE_ORDER.map((aisle) => ({
    aisle,
    lines: lines
      .filter((line) => line.aisle === aisle)
      .sort((a, b) => a.name.localeCompare(b.name, 'en-GB')),
  })).filter((section) => section.lines.length > 0);
}
