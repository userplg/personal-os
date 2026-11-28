# Food module (meal prep)

Recipes, a weekly meal plan and a shopping list generated from the plan. Mounted at `/food`.

Diagrams: [developer guide §11](../../../docs/developer-guide.md#11-the-food-module) · [user flows §7](../../../docs/user-flows.md#7-meal-prep).

```mermaid
flowchart LR
    recipes["Recipe book<br/>recipes + ingredients"] --> plan["Meal plan<br/>lunch & dinner,<br/>main + dessert, per day"]
    plan --> list["Shopping list<br/>worked out live from the plan"]
    list --> ticks[("ticks + hand-added items<br/>(the only stored list data)")]
```

## Files

| Path                                  | What it does                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------- |
| `index.tsx`                           | **Public API.** Exports `foodRoutes`                                                  |
| `screens/FoodHomeScreen.tsx`          | Week planner: week switcher, shopping-list card, recipe-book link, 7 day cards        |
| `screens/MealPickerScreen.tsx`        | Choose a recipe or free text for one course; tick extra days to plan it on each       |
| `screens/ShoppingListScreen.tsx`      | The week's list by supermarket section; tick off, add your own items                  |
| `screens/RecipeLibraryScreen.tsx`     | Recipe book, searchable, grouped by course                                            |
| `screens/RecipeDetailScreen.tsx`      | A recipe with a servings scaler, ingredients, method and notes                        |
| `screens/RecipeFormScreen.tsx`        | Create or edit a recipe                                                               |
| `components/DayCard.tsx`              | One day: lunch and dinner × main and dessert cells                                    |
| `components/WeekSwitcher.tsx`         | ‹ week › control                                                                      |
| `components/DayChips.tsx`             | Mon–Sun toggles used by the picker                                                    |
| `components/CheckRow.tsx`             | A tick-off shopping row                                                               |
| `components/IngredientEditor.tsx`     | Editable amount · unit · ingredient rows with suggestions                             |
| `hooks/useSelectedWeek.ts`            | The week being viewed, kept in the URL (`?week=`)                                     |
| `data/recipes.ts`                     | Create, update, archive recipes; find or create ingredients                           |
| `data/plan.ts`                        | Plan or clear meals; load a week's plan                                               |
| `data/shopping.ts`                    | Build the shopping list from the plan; ticks and hand-added items                     |
| `data/hooks.ts`                       | Live-query hooks                                                                      |
| `domain/units.ts`                     | Units, adding up amounts per unit family, scaling by servings                         |
| `domain/aisles.ts`                    | Supermarket sections and the name → section guess                                     |
| `domain/shopping.ts`                  | Combines planned ingredients into list lines and sections                             |
| `domain/week.ts`, `ingredientText.ts` | Week dates and labels, cooking times, ingredient name tidying, "name, note" splitting |
| `labels.ts`                           | Display names for slots, courses and units                                            |

## Key behaviours

- **Each day has lunch and dinner, each with a main and a dessert** (4 slots a day, 28 a week).
- **Plan once, eat all week:** the picker plans the same meal on every day you tick.
- **Servings default to 1.** Ingredient amounts scale from the recipe's servings to the planned servings.
- **The shopping list is never stored.** It is recalculated from the plan, so it always matches. Ticks (stored per week and ingredient) and hand-added items are kept.
- **Amounts add up within a unit family:** g/kg together, ml/l together, tsp/tbsp together, counts together. Different families show side by side ("100 ml + 2 tbsp").
- **Supermarket sections are guessed from the ingredient name** (`guessAisle`), e.g. "coconut milk" → Cupboard, "milk" → Dairy, "red pepper" → Fruit & veg, "pepper" → Herbs & spices.
- **"Chicken breast, diced"**: text after the first comma is a preparation note, so "diced" and "sliced" chicken are one ingredient on the list.
- **Free-text meals** ("Eating out") add nothing to the shopping list.
- **Removing a recipe** hides it from the book and picker; meals already planned keep showing it.

## Tests

- `domain/domain.test.ts`: units, totals, scaling, section guessing, list building, week helpers.
- `data/data.test.ts`: recipes, ingredient de-duplication, multi-day planning, shopping list totals and ticks, and the v2 → v3 database upgrade.
