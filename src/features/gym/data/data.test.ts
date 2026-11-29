import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PersonalOsDb } from '@/core/db';
import { newId } from '@/core/lib/ids';
import { createTestDb } from '@/test/testDb';
import {
  archiveExercise,
  createExercise,
  DuplicateExerciseError,
  ensureSeedExercises,
  listExercises,
} from './exercises';
import {
  findSessionRecords,
  loadExerciseHistory,
  loadPreviousSets,
  loadWorkoutDetail,
  loadWorkoutHistory,
} from './queries';
import { SEED_EXERCISES } from './seedExercises';
import {
  addExerciseToWorkout,
  addSet,
  countUnfinishedSets,
  deleteWorkout,
  finishWorkout,
  getActiveWorkout,
  moveWorkoutExercise,
  removeWorkoutExercise,
  startWorkout,
  toggleSetComplete,
  updateSet,
} from './workouts';

const SQUAT = 'seed-back-squat';
const BENCH = 'seed-barbell-bench-press';

let database: PersonalOsDb;

beforeEach(async () => {
  database = createTestDb();
  await database.open();
  await ensureSeedExercises(database);
});

afterEach(async () => {
  await database.delete();
});

/** Logs a complete workout of one exercise with the given [kg, reps] sets. */
async function logWorkout(
  exerciseId: string,
  sets: [number, number][],
  startedAt: number,
): Promise<string> {
  const workout = await startWorkout(database, startedAt);
  const workoutExercise = await addExerciseToWorkout(database, workout.id, exerciseId);
  const detail = await loadWorkoutDetail(database, workout.id);
  let setIds = detail!.exercises[0]!.sets.map((set) => set.id);
  for (let i = 1; i < sets.length; i++)
    setIds.push((await addSet(database, workoutExercise.id)).id);
  setIds = setIds.slice(0, sets.length);
  for (const [index, [weightKg, reps]] of sets.entries()) {
    await updateSet(database, setIds[index]!, { weightKg, reps });
    await toggleSetComplete(database, setIds[index]!, 'weight_reps');
  }
  await finishWorkout(database, workout.id, startedAt + 60 * 60_000);
  return workout.id;
}

describe('database upgrade', () => {
  it('upgrades a v1 database to the current version without losing data', async () => {
    const name = `upgrade-${newId()}`;
    const v1 = new Dexie(name);
    v1.version(1).stores({
      settings: 'key',
      activityLog: 'id, [module+kind], occurredAt, localDate',
    });
    await v1.table('settings').put({ key: 'weightUnit', value: 'lb', updatedAt: 1 });
    v1.close();

    const upgraded = new PersonalOsDb(name);
    await upgraded.open();
    expect(upgraded.verno).toBe(5);
    expect(await upgraded.settings.get('weightUnit')).toMatchObject({ value: 'lb' });
    expect(await upgraded.exercises.count()).toBe(0);
    await upgraded.delete();
  });
});

describe('exercise library', () => {
  it('seeds the built-in exercises once, with stable ids', async () => {
    expect(await ensureSeedExercises(database)).toBe(0);
    expect(await database.exercises.count()).toBe(SEED_EXERCISES.length);
    expect(await database.exercises.get(SQUAT)).toMatchObject({ name: 'Back Squat', isCustom: 0 });
    expect(new Set(SEED_EXERCISES.map((e) => e.id)).size).toBe(SEED_EXERCISES.length);
  });

  it('does not resurrect archived exercises when re-seeding', async () => {
    await archiveExercise(database, SQUAT);
    await ensureSeedExercises(database);
    expect((await listExercises(database)).some((e) => e.id === SQUAT)).toBe(false);
  });

  it('creates custom exercises and rejects duplicate names', async () => {
    const custom = await createExercise(database, {
      name: '  Belt Squat ',
      primaryMuscle: 'quads',
      equipment: 'machine',
      trackingType: 'weight_reps',
    });
    expect(custom.name).toBe('Belt Squat');
    expect(custom.isCustom).toBe(1);
    await expect(
      createExercise(database, {
        name: 'back squat',
        primaryMuscle: 'quads',
        equipment: 'barbell',
        trackingType: 'weight_reps',
      }),
    ).rejects.toBeInstanceOf(DuplicateExerciseError);
  });
});

describe('logging a workout', () => {
  it('keeps a single active workout', async () => {
    const first = await startWorkout(database);
    const second = await startWorkout(database);
    expect(second.id).toBe(first.id);
    expect((await getActiveWorkout(database))?.id).toBe(first.id);
  });

  it('adds exercises with one empty set, and new sets copy the last values', async () => {
    const workout = await startWorkout(database);
    const workoutExercise = await addExerciseToWorkout(database, workout.id, SQUAT);
    const [firstSet] = (await loadWorkoutDetail(database, workout.id))!.exercises[0]!.sets;
    expect(firstSet).toMatchObject({ weightKg: null, reps: null, completedAt: null });

    await updateSet(database, firstSet!.id, { weightKg: 100, reps: 5 });
    const second = await addSet(database, workoutExercise.id);
    expect(second).toMatchObject({ weightKg: 100, reps: 5, position: 2, exerciseId: SQUAT });
  });

  it('only completes a set that has values, using fallbacks when empty', async () => {
    const workout = await startWorkout(database);
    await addExerciseToWorkout(database, workout.id, SQUAT);
    const [set] = (await loadWorkoutDetail(database, workout.id))!.exercises[0]!.sets;

    expect(await toggleSetComplete(database, set!.id, 'weight_reps')).toBe(false);
    expect(
      await toggleSetComplete(database, set!.id, 'weight_reps', {
        weightKg: 90,
        reps: 8,
        durationS: null,
      }),
    ).toBe(true);
    const stored = await database.sets.get(set!.id);
    expect(stored).toMatchObject({ weightKg: 90, reps: 8 });
    expect(stored?.completedAt).not.toBeNull();

    await toggleSetComplete(database, set!.id, 'weight_reps');
    expect((await database.sets.get(set!.id))?.completedAt).toBeNull();
  });

  it('reorders and removes exercises', async () => {
    const workout = await startWorkout(database);
    const squat = await addExerciseToWorkout(database, workout.id, SQUAT);
    await addExerciseToWorkout(database, workout.id, BENCH);

    await moveWorkoutExercise(database, squat.id, 1);
    let detail = await loadWorkoutDetail(database, workout.id);
    expect(detail!.exercises.map((e) => e.exercise.id)).toEqual([BENCH, SQUAT]);

    await removeWorkoutExercise(database, squat.id);
    detail = await loadWorkoutDetail(database, workout.id);
    expect(detail!.exercises.map((e) => e.exercise.id)).toEqual([BENCH]);
  });

  it('finishing discards unfinished sets and empty exercises, and logs activity', async () => {
    const workout = await startWorkout(database);
    const squat = await addExerciseToWorkout(database, workout.id, SQUAT);
    await addExerciseToWorkout(database, workout.id, BENCH); // left empty
    const [set] = (await loadWorkoutDetail(database, workout.id))!.exercises[0]!.sets;
    await updateSet(database, set!.id, { weightKg: 100, reps: 5 });
    await toggleSetComplete(database, set!.id, 'weight_reps');
    await addSet(database, squat.id); // not done

    expect(await countUnfinishedSets(database, workout.id)).toBe(2);
    await finishWorkout(database, workout.id);

    const detail = await loadWorkoutDetail(database, workout.id);
    expect(detail!.workout.endedAt).not.toBeNull();
    expect(detail!.exercises).toHaveLength(1);
    expect(detail!.exercises[0]!.sets).toHaveLength(1);
    expect(await getActiveWorkout(database)).toBeUndefined();

    const activity = await database.activityLog.toArray();
    expect(activity).toHaveLength(1); // first session: no PRs
    expect(activity[0]).toMatchObject({
      kind: 'workout_completed',
      entityId: workout.id,
      value: 500,
    });
  });
});

describe('history and records', () => {
  const day = 24 * 60 * 60_000;
  const t0 = new Date(2026, 10, 1, 18).getTime();

  it('shows previous sets and history, newest first', async () => {
    await logWorkout(SQUAT, [[100, 5]], t0);
    await logWorkout(
      SQUAT,
      [
        [105, 5],
        [105, 4],
      ],
      t0 + 2 * day,
    );

    const previous = await loadPreviousSets(database, SQUAT, t0 + 3 * day);
    expect(previous.map((s) => [s.weightKg, s.reps])).toEqual([
      [105, 5],
      [105, 4],
    ]);
    expect(await loadPreviousSets(database, SQUAT, t0 + day)).toHaveLength(1);

    const history = await loadExerciseHistory(database, SQUAT);
    expect(history.map((s) => s.workout.startedAt)).toEqual([t0 + 2 * day, t0]);

    const workouts = await loadWorkoutHistory(database);
    expect(workouts[0]).toMatchObject({
      setCount: 2,
      volumeKg: 945,
      exerciseNames: ['Back Squat'],
    });
  });

  it('detects and logs PRs against earlier workouts only', async () => {
    await logWorkout(SQUAT, [[100, 5]], t0);
    const second = await logWorkout(SQUAT, [[110, 3]], t0 + 2 * day);

    const records = await findSessionRecords(
      database,
      (await loadWorkoutDetail(database, second))!,
    );
    expect(records).toHaveLength(1);
    expect(records[0]!.records.heaviest?.value).toBe(110);
    expect(records[0]!.records.reps).toBeUndefined();

    const prEvents = await database.activityLog
      .where('[module+kind]')
      .equals(['gym', 'pr_set'])
      .toArray();
    expect(prEvents.map((e) => e.metadata?.['recordType']).sort()).toEqual([
      'heaviest',
      'oneRepMax',
    ]);
  });

  it('deleting a workout removes it from history and its activity', async () => {
    const id = await logWorkout(SQUAT, [[100, 5]], t0);
    await deleteWorkout(database, id);
    expect(await loadWorkoutDetail(database, id)).toBeNull();
    expect(await loadWorkoutHistory(database)).toHaveLength(0);
    expect(await loadExerciseHistory(database, SQUAT)).toHaveLength(0);
    const activity = await database.activityLog.toArray();
    expect(activity.every((a) => a.deletedAt !== null)).toBe(true);
  });
});
