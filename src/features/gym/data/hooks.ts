import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/core/db';
import type { PersonalRecords } from '../domain';
import { listExercises } from './exercises';
import {
  findSessionRecords,
  loadExerciseHistory,
  loadExerciseRecords,
  loadPreviousSets,
  loadWorkoutDetail,
  loadWorkoutHistory,
} from './queries';
import { getActiveWorkout } from './workouts';

/*
 * Live queries: components re-render automatically whenever the data changes.
 * `undefined` means "still loading"; `null` means "not found".
 */

export function useActiveWorkout() {
  return useLiveQuery(async () => (await getActiveWorkout(db)) ?? null, []);
}

export function useWorkoutDetail(workoutId: string | undefined) {
  return useLiveQuery(
    async () => (workoutId ? loadWorkoutDetail(db, workoutId) : null),
    [workoutId],
  );
}

export function useWorkoutHistory() {
  return useLiveQuery(() => loadWorkoutHistory(db), []);
}

export function useExercises() {
  return useLiveQuery(() => listExercises(db), []);
}

export function useExercise(exerciseId: string | undefined) {
  return useLiveQuery(
    async () => (exerciseId ? ((await db.exercises.get(exerciseId)) ?? null) : null),
    [exerciseId],
  );
}

export function useExerciseHistory(exerciseId: string | undefined) {
  return useLiveQuery(
    async () => (exerciseId ? loadExerciseHistory(db, exerciseId) : []),
    [exerciseId],
  );
}

export function useExerciseRecords(exerciseId: string | undefined) {
  return useLiveQuery(
    async (): Promise<PersonalRecords> => (exerciseId ? loadExerciseRecords(db, exerciseId) : {}),
    [exerciseId],
  );
}

export function usePreviousSets(exerciseId: string, beforeStartedAt: number) {
  return useLiveQuery(
    () => loadPreviousSets(db, exerciseId, beforeStartedAt),
    [exerciseId, beforeStartedAt],
    [],
  );
}

export function useSessionRecords(workoutId: string | undefined) {
  return useLiveQuery(async () => {
    if (!workoutId) return [];
    const detail = await loadWorkoutDetail(db, workoutId);
    return detail ? findSessionRecords(db, detail) : [];
  }, [workoutId]);
}
