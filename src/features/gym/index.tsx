import type { RouteObject } from 'react-router';
import { lazyScreens } from '@/core/lib/lazyRoute';

// All gym screens load as one chunk, the first time a /gym route opens.
const screen = lazyScreens(() => import('./screens'));

/** The gym module's routes, mounted at /gym by the app shell. */
export const gymRoutes: RouteObject = {
  path: 'gym',
  lazy: screen('GymLayout'),
  children: [
    { index: true, lazy: screen('GymHomeScreen') },
    { path: 'workouts/:workoutId', lazy: screen('WorkoutDetailScreen') },
    { path: 'workouts/:workoutId/log', lazy: screen('WorkoutLogScreen') },
    { path: 'workouts/:workoutId/edit', lazy: screen('WorkoutEditScreen') },
    { path: 'workouts/:workoutId/add-exercise', lazy: screen('AddExerciseScreen') },
    { path: 'exercises', lazy: screen('ExerciseLibraryScreen') },
    { path: 'exercises/new', lazy: screen('ExerciseFormScreen') },
    { path: 'exercises/:exerciseId', lazy: screen('ExerciseDetailScreen') },
    { path: 'exercises/:exerciseId/edit', lazy: screen('ExerciseFormScreen') },
  ],
};
