import type { RouteObject } from 'react-router';
import { lazyScreens } from '@/core/lib/lazyRoute';

// All food screens load as one chunk, the first time a /food route opens.
const screen = lazyScreens(() => import('./screens'));

/** The food (meal prep) module's routes, mounted at /food by the app shell. */
export const foodRoutes: RouteObject = {
  path: 'food',
  children: [
    { index: true, lazy: screen('FoodHomeScreen') },
    { path: 'plan', lazy: screen('MealPickerScreen') },
    { path: 'shopping', lazy: screen('ShoppingListScreen') },
    { path: 'recipes', lazy: screen('RecipeLibraryScreen') },
    { path: 'recipes/new', lazy: screen('RecipeFormScreen') },
    { path: 'recipes/:recipeId', lazy: screen('RecipeDetailScreen') },
    { path: 'recipes/:recipeId/edit', lazy: screen('RecipeFormScreen') },
  ],
};
