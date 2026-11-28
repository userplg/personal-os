import type { RouteObject } from 'react-router';
import { FoodHomeScreen } from './screens/FoodHomeScreen';
import { MealPickerScreen } from './screens/MealPickerScreen';
import { RecipeDetailScreen } from './screens/RecipeDetailScreen';
import { RecipeFormScreen } from './screens/RecipeFormScreen';
import { RecipeLibraryScreen } from './screens/RecipeLibraryScreen';
import { ShoppingListScreen } from './screens/ShoppingListScreen';

/** The food (meal prep) module's routes, mounted at /food by the app shell. */
export const foodRoutes: RouteObject = {
  path: 'food',
  children: [
    { index: true, element: <FoodHomeScreen /> },
    { path: 'plan', element: <MealPickerScreen /> },
    { path: 'shopping', element: <ShoppingListScreen /> },
    { path: 'recipes', element: <RecipeLibraryScreen /> },
    { path: 'recipes/new', element: <RecipeFormScreen /> },
    { path: 'recipes/:recipeId', element: <RecipeDetailScreen /> },
    { path: 'recipes/:recipeId/edit', element: <RecipeFormScreen /> },
  ],
};
