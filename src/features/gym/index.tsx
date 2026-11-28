import type { RouteObject } from 'react-router';
import { AddExerciseScreen } from './screens/AddExerciseScreen';
import { ExerciseDetailScreen } from './screens/ExerciseDetailScreen';
import { ExerciseFormScreen } from './screens/ExerciseFormScreen';
import { ExerciseLibraryScreen } from './screens/ExerciseLibraryScreen';
import { GymHomeScreen } from './screens/GymHomeScreen';
import { GymLayout } from './screens/GymLayout';
import { WorkoutDetailScreen } from './screens/WorkoutDetailScreen';
import { WorkoutEditScreen } from './screens/WorkoutEditScreen';
import { WorkoutLogScreen } from './screens/WorkoutLogScreen';

/** The gym module's routes, mounted at /gym by the app shell. */
export const gymRoutes: RouteObject = {
  path: 'gym',
  element: <GymLayout />,
  children: [
    { index: true, element: <GymHomeScreen /> },
    { path: 'workouts/:workoutId', element: <WorkoutDetailScreen /> },
    { path: 'workouts/:workoutId/log', element: <WorkoutLogScreen /> },
    { path: 'workouts/:workoutId/edit', element: <WorkoutEditScreen /> },
    { path: 'workouts/:workoutId/add-exercise', element: <AddExerciseScreen /> },
    { path: 'exercises', element: <ExerciseLibraryScreen /> },
    { path: 'exercises/new', element: <ExerciseFormScreen /> },
    { path: 'exercises/:exerciseId', element: <ExerciseDetailScreen /> },
    { path: 'exercises/:exerciseId/edit', element: <ExerciseFormScreen /> },
  ],
};
