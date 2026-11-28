import { recordActivity } from '@/core/activity';
import {
  newRecordBase,
  type PersonalOsDb,
  type SetType,
  type WorkoutExerciseRecord,
  type WorkoutRecord,
  type WorkoutSetRecord,
} from '@/core/db';
import { toLocalDate } from '@/core/lib/dates';
import { defaultWorkoutName, hasRequiredValues, totalVolumeKg } from '../domain';
import { findSessionRecords, loadWorkoutDetail } from './queries';

/*
 * All writes happen immediately, so an in-progress workout survives the app
 * being closed or killed at any moment.
 */

function alive<T extends { deletedAt: number | null }>(record: T | undefined): record is T {
  return record !== undefined && record.deletedAt === null;
}

/** Returns the workout in progress, if any (the most recently started). */
export async function getActiveWorkout(database: PersonalOsDb): Promise<WorkoutRecord | undefined> {
  return database.workouts
    .orderBy('startedAt')
    .reverse()
    .filter((workout) => workout.deletedAt === null && workout.endedAt === null)
    .first();
}

/** Starts a new empty workout, or returns the one already in progress. */
export async function startWorkout(
  database: PersonalOsDb,
  now: number = Date.now(),
): Promise<WorkoutRecord> {
  return database.transaction('rw', database.workouts, async () => {
    const active = await getActiveWorkout(database);
    if (active) return active;
    const workout: WorkoutRecord = {
      ...newRecordBase(now),
      name: defaultWorkoutName(new Date(now)),
      templateId: null,
      startedAt: now,
      endedAt: null,
      localDate: toLocalDate(now),
      notes: null,
    };
    await database.workouts.add(workout);
    return workout;
  });
}

export async function renameWorkout(database: PersonalOsDb, id: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) return;
  await database.workouts.update(id, { name: trimmed, updatedAt: Date.now() });
}

async function nextPosition<T extends { position: number; deletedAt: number | null }>(
  records: T[],
): Promise<number> {
  const positions = records.filter((record) => record.deletedAt === null).map((r) => r.position);
  return positions.length === 0 ? 1 : Math.max(...positions) + 1;
}

/** Adds an exercise to a workout with one empty set ready to fill in. */
export async function addExerciseToWorkout(
  database: PersonalOsDb,
  workoutId: string,
  exerciseId: string,
): Promise<WorkoutExerciseRecord> {
  return database.transaction('rw', database.workoutExercises, database.sets, async () => {
    const siblings = await database.workoutExercises.where('workoutId').equals(workoutId).toArray();
    const workoutExercise: WorkoutExerciseRecord = {
      ...newRecordBase(),
      workoutId,
      exerciseId,
      position: await nextPosition(siblings),
      notes: null,
    };
    await database.workoutExercises.add(workoutExercise);
    await addSet(database, workoutExercise.id);
    return workoutExercise;
  });
}

/** Removes an exercise (and its sets) from a workout. */
export async function removeWorkoutExercise(database: PersonalOsDb, workoutExerciseId: string) {
  const now = Date.now();
  await database.transaction('rw', database.workoutExercises, database.sets, async () => {
    await database.workoutExercises.update(workoutExerciseId, { deletedAt: now, updatedAt: now });
    await database.sets
      .where('workoutExerciseId')
      .equals(workoutExerciseId)
      .modify({ deletedAt: now, updatedAt: now });
  });
}

/** Moves an exercise one place up (-1) or down (+1) within its workout. */
export async function moveWorkoutExercise(
  database: PersonalOsDb,
  workoutExerciseId: string,
  direction: -1 | 1,
) {
  await database.transaction('rw', database.workoutExercises, async () => {
    const current = await database.workoutExercises.get(workoutExerciseId);
    if (!alive(current)) return;
    const siblings = (
      await database.workoutExercises.where('workoutId').equals(current.workoutId).toArray()
    )
      .filter((record) => record.deletedAt === null)
      .sort((a, b) => a.position - b.position);
    const index = siblings.findIndex((record) => record.id === workoutExerciseId);
    const neighbour = siblings[index + direction];
    if (!neighbour) return;
    const now = Date.now();
    await database.workoutExercises.update(current.id, {
      position: neighbour.position,
      updatedAt: now,
    });
    await database.workoutExercises.update(neighbour.id, {
      position: current.position,
      updatedAt: now,
    });
  });
}

/** Adds a set, pre-filled with the values of the exercise's last set in this workout. */
export async function addSet(
  database: PersonalOsDb,
  workoutExerciseId: string,
): Promise<WorkoutSetRecord> {
  return database.transaction('rw', database.workoutExercises, database.sets, async () => {
    const workoutExercise = await database.workoutExercises.get(workoutExerciseId);
    if (!alive(workoutExercise)) throw new Error('Exercise not found in workout.');
    const siblings = (
      await database.sets.where('workoutExerciseId').equals(workoutExerciseId).toArray()
    )
      .filter((record) => record.deletedAt === null)
      .sort((a, b) => a.position - b.position);
    const last = siblings.at(-1);
    const set: WorkoutSetRecord = {
      ...newRecordBase(),
      workoutExerciseId,
      workoutId: workoutExercise.workoutId,
      exerciseId: workoutExercise.exerciseId,
      position: await nextPosition(siblings),
      setType: 'working',
      weightKg: last?.weightKg ?? null,
      reps: last?.reps ?? null,
      durationS: last?.durationS ?? null,
      completedAt: null,
    };
    await database.sets.add(set);
    return set;
  });
}

export type SetPatch = Partial<Pick<WorkoutSetRecord, 'weightKg' | 'reps' | 'durationS'>> & {
  setType?: SetType;
};

export async function updateSet(database: PersonalOsDb, setId: string, patch: SetPatch) {
  await database.sets.update(setId, { ...patch, updatedAt: Date.now() });
}

export async function deleteSet(database: PersonalOsDb, setId: string) {
  const now = Date.now();
  await database.sets.update(setId, { deletedAt: now, updatedAt: now });
}

/**
 * Ticks a set off (or un-ticks it). Missing values are filled from `fallback`
 * (what was done last time). Returns false if the set still lacks values.
 */
export async function toggleSetComplete(
  database: PersonalOsDb,
  setId: string,
  trackingType: 'weight_reps' | 'reps' | 'time',
  fallback?: Pick<WorkoutSetRecord, 'weightKg' | 'reps' | 'durationS'>,
): Promise<boolean> {
  return database.transaction('rw', database.sets, async () => {
    const set = await database.sets.get(setId);
    if (!alive(set)) return false;
    const now = Date.now();
    if (set.completedAt !== null) {
      await database.sets.update(setId, { completedAt: null, updatedAt: now });
      return true;
    }
    const values = {
      weightKg: set.weightKg ?? fallback?.weightKg ?? null,
      reps: set.reps ?? fallback?.reps ?? null,
      durationS: set.durationS ?? fallback?.durationS ?? null,
    };
    if (!hasRequiredValues(values, trackingType)) return false;
    await database.sets.update(setId, { ...values, completedAt: now, updatedAt: now });
    return true;
  });
}

/** Number of sets in a workout that haven't been ticked off. */
export async function countUnfinishedSets(database: PersonalOsDb, workoutId: string) {
  const sets = await database.sets.where('workoutId').equals(workoutId).toArray();
  return sets.filter((set) => set.deletedAt === null && set.completedAt === null).length;
}

/**
 * Finishes a workout: discards unfinished sets and exercises left empty,
 * stamps the end time and records activity (workout completed + any new PRs).
 */
export async function finishWorkout(
  database: PersonalOsDb,
  workoutId: string,
  now: number = Date.now(),
): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.workouts,
      database.workoutExercises,
      database.sets,
      database.exercises,
      database.activityLog,
    ],
    async () => {
      const workout = await database.workouts.get(workoutId);
      if (!alive(workout) || workout.endedAt !== null) return;

      const sets = await database.sets.where('workoutId').equals(workoutId).toArray();
      await database.sets
        .where('workoutId')
        .equals(workoutId)
        .filter((set) => set.deletedAt === null && set.completedAt === null)
        .modify({ deletedAt: now, updatedAt: now });

      const completedByExercise = new Set(
        sets
          .filter((set) => set.deletedAt === null && set.completedAt !== null)
          .map((s) => s.workoutExerciseId),
      );
      await database.workoutExercises
        .where('workoutId')
        .equals(workoutId)
        .filter((record) => record.deletedAt === null && !completedByExercise.has(record.id))
        .modify({ deletedAt: now, updatedAt: now });

      await database.workouts.update(workoutId, { endedAt: now, updatedAt: now });

      const detail = await loadWorkoutDetail(database, workoutId);
      if (!detail) return;
      const allSets = detail.exercises.flatMap((entry) => entry.sets);
      await recordActivity(database, {
        module: 'gym',
        kind: 'workout_completed',
        entityType: 'workout',
        entityId: workoutId,
        occurredAt: now,
        value: totalVolumeKg(allSets),
        metadata: { durationMs: now - workout.startedAt, exerciseCount: detail.exercises.length },
      });
      const records = await findSessionRecords(database, detail);
      for (const { exercise, records: beaten } of records) {
        for (const [type, record] of Object.entries(beaten)) {
          await recordActivity(database, {
            module: 'gym',
            kind: 'pr_set',
            entityType: 'exercise',
            entityId: exercise.id,
            occurredAt: now,
            value: record.value,
            metadata: { recordType: type, workoutId },
          });
        }
      }
    },
  );
}

/** Deletes a workout (soft delete) together with its exercises, sets and activity. */
export async function deleteWorkout(database: PersonalOsDb, workoutId: string) {
  const now = Date.now();
  const stamp = { deletedAt: now, updatedAt: now };
  await database.transaction(
    'rw',
    [database.workouts, database.workoutExercises, database.sets, database.activityLog],
    async () => {
      await database.workouts.update(workoutId, stamp);
      await database.workoutExercises.where('workoutId').equals(workoutId).modify(stamp);
      await database.sets.where('workoutId').equals(workoutId).modify(stamp);
      await database.activityLog
        .where('[module+kind]')
        .anyOf([
          ['gym', 'workout_completed'],
          ['gym', 'pr_set'],
        ])
        .filter(
          (activity) =>
            activity.entityId === workoutId || activity.metadata?.['workoutId'] === workoutId,
        )
        .modify(stamp);
    },
  );
}
