import {
  newRecordBase,
  type Equipment,
  type ExerciseRecord,
  type MuscleGroup,
  type PersonalOsDb,
  type TrackingType,
} from '@/core/db';
import { SEED_EXERCISES } from './seedExercises';

/**
 * Adds any built-in exercises that aren't in the database yet. Idempotent:
 * safe to call on every launch, never overwrites or resurrects archived ones,
 * and new library entries appear automatically after an app update.
 */
export async function ensureSeedExercises(database: PersonalOsDb): Promise<number> {
  return database.transaction('rw', database.exercises, async () => {
    const existing = new Set(
      (await database.exercises.bulkGet(SEED_EXERCISES.map((seed) => seed.id)))
        .filter((record) => record !== undefined)
        .map((record) => record.id),
    );
    const now = Date.now();
    const missing: ExerciseRecord[] = SEED_EXERCISES.filter((seed) => !existing.has(seed.id)).map(
      (seed) => ({
        ...newRecordBase(now),
        ...seed,
        isCustom: 0,
        notes: null,
        archivedAt: null,
      }),
    );
    if (missing.length > 0) await database.exercises.bulkAdd(missing);
    return missing.length;
  });
}

/** Active (not archived or deleted) exercises, sorted by name. */
export async function listExercises(database: PersonalOsDb): Promise<ExerciseRecord[]> {
  const all = await database.exercises.orderBy('name').toArray();
  return all.filter((exercise) => exercise.deletedAt === null && exercise.archivedAt === null);
}

export interface ExerciseInput {
  name: string;
  primaryMuscle: MuscleGroup;
  equipment: Equipment;
  trackingType: TrackingType;
}

export class DuplicateExerciseError extends Error {
  constructor(name: string) {
    super(`An exercise called "${name}" already exists.`);
    this.name = 'DuplicateExerciseError';
  }
}

async function assertUniqueName(database: PersonalOsDb, name: string, exceptId?: string) {
  const wanted = name.trim().toLowerCase();
  const clash = (await listExercises(database)).find(
    (exercise) => exercise.name.toLowerCase() === wanted && exercise.id !== exceptId,
  );
  if (clash) throw new DuplicateExerciseError(clash.name);
}

export async function createExercise(
  database: PersonalOsDb,
  input: ExerciseInput,
): Promise<ExerciseRecord> {
  const name = input.name.trim();
  if (!name) throw new Error('Exercise name is required.');
  await assertUniqueName(database, name);
  const record: ExerciseRecord = {
    ...newRecordBase(),
    name,
    primaryMuscle: input.primaryMuscle,
    equipment: input.equipment,
    trackingType: input.trackingType,
    isCustom: 1,
    notes: null,
    archivedAt: null,
  };
  await database.exercises.add(record);
  return record;
}

export async function updateExercise(
  database: PersonalOsDb,
  id: string,
  input: ExerciseInput,
): Promise<void> {
  const name = input.name.trim();
  if (!name) throw new Error('Exercise name is required.');
  await assertUniqueName(database, name, id);
  await database.exercises.update(id, { ...input, name, updatedAt: Date.now() });
}

/** Hides an exercise from lists. Its history and records are kept. */
export async function archiveExercise(database: PersonalOsDb, id: string): Promise<void> {
  const now = Date.now();
  await database.exercises.update(id, { archivedAt: now, updatedAt: now });
}
