import type {
  ExerciseRecord,
  PersonalOsDb,
  WorkoutExerciseRecord,
  WorkoutRecord,
  WorkoutSetRecord,
} from '@/core/db';
import {
  computePersonalRecords,
  countedSets,
  findNewRecords,
  totalVolumeKg,
  type PersonalRecords,
} from '../domain';

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;
const notDeleted = <T extends { deletedAt: number | null }>(record: T) => record.deletedAt === null;

export interface WorkoutExerciseDetail {
  workoutExercise: WorkoutExerciseRecord;
  exercise: ExerciseRecord;
  sets: WorkoutSetRecord[];
}

export interface WorkoutDetail {
  workout: WorkoutRecord;
  exercises: WorkoutExerciseDetail[];
}

/** A workout with its exercises and sets, in display order. */
export async function loadWorkoutDetail(
  database: PersonalOsDb,
  workoutId: string,
): Promise<WorkoutDetail | null> {
  const workout = await database.workouts.get(workoutId);
  if (!workout || workout.deletedAt !== null) return null;

  const [workoutExercises, sets] = await Promise.all([
    database.workoutExercises.where('workoutId').equals(workoutId).filter(notDeleted).toArray(),
    database.sets.where('workoutId').equals(workoutId).filter(notDeleted).toArray(),
  ]);
  const exercises = await database.exercises.bulkGet(workoutExercises.map((we) => we.exerciseId));
  const exerciseById = new Map(
    exercises.filter((e): e is ExerciseRecord => e !== undefined).map((e) => [e.id, e]),
  );

  return {
    workout,
    exercises: workoutExercises.sort(byPosition).flatMap((workoutExercise) => {
      const exercise = exerciseById.get(workoutExercise.exerciseId);
      if (!exercise) return [];
      return [
        {
          workoutExercise,
          exercise,
          sets: sets.filter((s) => s.workoutExerciseId === workoutExercise.id).sort(byPosition),
        },
      ];
    }),
  };
}

/** Completed, non-deleted workouts by id (helper for history queries). */
async function completedWorkoutsById(database: PersonalOsDb, ids: string[]) {
  const workouts = await database.workouts.bulkGet([...new Set(ids)]);
  return new Map(
    workouts
      .filter(
        (w): w is WorkoutRecord => w !== undefined && w.deletedAt === null && w.endedAt !== null,
      )
      .map((w) => [w.id, w]),
  );
}

export interface ExerciseSession {
  workout: WorkoutRecord;
  sets: WorkoutSetRecord[];
}

/** Every completed workout that included this exercise, newest first, with its completed sets. */
export async function loadExerciseHistory(
  database: PersonalOsDb,
  exerciseId: string,
): Promise<ExerciseSession[]> {
  const sets = await database.sets
    .where('exerciseId')
    .equals(exerciseId)
    .filter((set) => set.deletedAt === null && set.completedAt !== null)
    .toArray();
  const workouts = await completedWorkoutsById(
    database,
    sets.map((set) => set.workoutId),
  );
  const sessions = new Map<string, ExerciseSession>();
  for (const set of sets) {
    const workout = workouts.get(set.workoutId);
    if (!workout) continue;
    const session = sessions.get(workout.id) ?? { workout, sets: [] };
    session.sets.push(set);
    sessions.set(workout.id, session);
  }
  return [...sessions.values()]
    .map((session) => ({ ...session, sets: session.sets.sort(byPosition) }))
    .sort((a, b) => b.workout.startedAt - a.workout.startedAt);
}

/** Personal records for one exercise across all completed workouts. */
export async function loadExerciseRecords(
  database: PersonalOsDb,
  exerciseId: string,
): Promise<PersonalRecords> {
  const history = await loadExerciseHistory(database, exerciseId);
  return computePersonalRecords(history.flatMap((session) => session.sets));
}

/**
 * The sets from the most recent completed session of an exercise that started
 * before `beforeStartedAt` — shown as "previous" while logging.
 */
export async function loadPreviousSets(
  database: PersonalOsDb,
  exerciseId: string,
  beforeStartedAt: number,
): Promise<WorkoutSetRecord[]> {
  const history = await loadExerciseHistory(database, exerciseId);
  return history.find((session) => session.workout.startedAt < beforeStartedAt)?.sets ?? [];
}

export interface SessionRecords {
  exercise: ExerciseRecord;
  records: PersonalRecords;
}

/**
 * Records beaten in a workout, compared with all workouts that started before it.
 * Computed from data (not stored), so it stays correct when past workouts are edited.
 */
export async function findSessionRecords(
  database: PersonalOsDb,
  detail: WorkoutDetail,
): Promise<SessionRecords[]> {
  const results: SessionRecords[] = [];
  for (const { exercise, sets } of detail.exercises) {
    const history = await loadExerciseHistory(database, exercise.id);
    const previous = history
      .filter((session) => session.workout.startedAt < detail.workout.startedAt)
      .flatMap((session) => session.sets);
    const records = findNewRecords(previous, sets);
    if (Object.keys(records).length > 0) results.push({ exercise, records });
  }
  return results;
}

export interface WorkoutSummary {
  workout: WorkoutRecord;
  exerciseNames: string[];
  setCount: number;
  volumeKg: number;
}

/** Completed workouts, newest first, with summary figures. */
export async function loadWorkoutHistory(
  database: PersonalOsDb,
  limit = 100,
): Promise<WorkoutSummary[]> {
  const workouts = await database.workouts
    .orderBy('startedAt')
    .reverse()
    .filter((workout) => workout.deletedAt === null && workout.endedAt !== null)
    .limit(limit)
    .toArray();

  return Promise.all(
    workouts.map(async (workout) => {
      const detail = await loadWorkoutDetail(database, workout.id);
      const sets = detail?.exercises.flatMap((entry) => entry.sets) ?? [];
      return {
        workout,
        exerciseNames: detail?.exercises.map((entry) => entry.exercise.name) ?? [],
        setCount: countedSets(sets).length,
        volumeKg: totalVolumeKg(sets),
      };
    }),
  );
}
