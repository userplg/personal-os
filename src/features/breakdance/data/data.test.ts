import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DANCE_BRANCHES, PersonalOsDb, UNLOCK_LEVEL } from '@/core/db';
import { newId } from '@/core/lib/ids';
import { createTestDb } from '@/test/testDb';
import { BRANCH_ORDER, UNLOCK_LEVEL as DOMAIN_UNLOCK_LEVEL } from '../domain';
import {
  archiveMove,
  createMove,
  ensureSeedMoves,
  listMoves,
  loadMoveDetail,
  MoveValidationError,
  setMoveLevel,
  updateMove,
  type MoveInput,
} from './moves';
import { deletePractice, listPractices, PracticeValidationError, savePractice } from './practice';
import { SEED_MOVES } from './seedMoves';
import {
  addVideo,
  comparisonPair,
  deleteVideo,
  loadMediaBlob,
  loadVideo,
  MAX_VIDEO_BYTES,
  VideoError,
} from './videos';

let database: PersonalOsDb;

beforeEach(async () => {
  database = createTestDb();
  await database.open();
});

afterEach(async () => {
  await database.delete();
});

function custom(overrides: Partial<MoveInput> = {}): MoveInput {
  return {
    name: 'Pretzel',
    branch: 'footwork',
    description: null,
    prerequisiteIds: [],
    notes: null,
    ...overrides,
  };
}

describe('database upgrade', () => {
  it('upgrades a v3 database to v4 and keeps existing data', async () => {
    const name = `upgrade-${newId()}`;
    const v3 = new Dexie(name);
    v3.version(1).stores({
      settings: 'key',
      activityLog: 'id, [module+kind], occurredAt, localDate',
    });
    v3.version(2).stores({
      exercises: 'id, name',
      workouts: 'id, startedAt',
      workoutExercises: 'id, workoutId, exerciseId',
      sets: 'id, workoutExerciseId, workoutId, exerciseId',
    });
    v3.version(3).stores({
      recipes: 'id, title',
      ingredients: 'id, key',
      recipeIngredients: 'id, recipeId, ingredientId',
      mealPlanEntries: 'id, localDate',
      shoppingItems: 'id, weekStart',
      shoppingChecks: 'id, weekStart',
    });
    await v3.table('recipes').put({ id: 'r1', title: 'Curry', deletedAt: null });
    v3.close();

    const upgraded = new PersonalOsDb(name);
    await upgraded.open();
    expect(upgraded.verno).toBe(4);
    expect(await upgraded.recipes.get('r1')).toMatchObject({ title: 'Curry' });
    expect(await upgraded.danceMoves.count()).toBe(0);
    await upgraded.delete();
  });

  it('keeps the domain copies of the constants in step with core/db', () => {
    expect(BRANCH_ORDER).toEqual(DANCE_BRANCHES);
    expect(DOMAIN_UNLOCK_LEVEL).toBe(UNLOCK_LEVEL);
  });
});

describe('starter tree', () => {
  it('has valid, unique ids and prerequisites that exist', () => {
    const ids = new Set(SEED_MOVES.map((m) => m.id));
    expect(ids.size).toBe(SEED_MOVES.length);
    for (const seed of SEED_MOVES) {
      for (const pre of seed.prerequisiteIds)
        expect(ids.has(pre), `${seed.id} → ${pre}`).toBe(true);
    }
    for (const branch of DANCE_BRANCHES) {
      expect(SEED_MOVES.some((m) => m.branch === branch)).toBe(true);
    }
  });

  it('seeds once, and never brings back a removed move', async () => {
    expect(await ensureSeedMoves(database)).toBe(SEED_MOVES.length);
    expect(await ensureSeedMoves(database)).toBe(0);
    await archiveMove(database, 'bd-six-step');
    expect(await ensureSeedMoves(database)).toBe(0);
    const moves = await listMoves(database);
    expect(moves).toHaveLength(SEED_MOVES.length - 1);
    expect(moves[0]!.branch).toBe('toprock');
  });
});

describe('moves', () => {
  beforeEach(async () => {
    await ensureSeedMoves(database);
  });

  it('records level changes in the history and the activity log', async () => {
    await setMoveLevel(database, 'bd-six-step', 2, 1000);
    await setMoveLevel(database, 'bd-six-step', 2, 2000); // unchanged: ignored
    await setMoveLevel(database, 'bd-six-step', 3, 3000);

    const detail = await loadMoveDetail(database, 'bd-six-step');
    expect(detail!.move.level).toBe(3);
    expect(detail!.levelHistory.map((c) => [c.fromLevel, c.toLevel])).toEqual([
      [2, 3],
      [0, 2],
    ]);
    expect(detail!.unlocks.map((m) => m.id)).toContain('bd-three-step');
    const activity = await database.activityLog.toArray();
    expect(activity.map((a) => [a.kind, a.value])).toEqual([
      ['move_level_changed', 2],
      ['move_level_changed', 3],
    ]);
  });

  it('adds a custom move at the end of its branch', async () => {
    const created = await createMove(
      database,
      custom({ name: '  Pretzel ', prerequisiteIds: ['bd-six-step', 'bd-six-step', 'missing'] }),
    );
    expect(created).toMatchObject({ name: 'Pretzel', level: 0, isCustom: 1 });
    expect(created.prerequisiteIds).toEqual(['bd-six-step']);
    const footwork = (await listMoves(database)).filter((m) => m.branch === 'footwork');
    expect(footwork.at(-1)!.id).toBe(created.id);
  });

  it('rejects empty and duplicate names, and loops', async () => {
    await expect(createMove(database, custom({ name: ' ' }))).rejects.toThrow(MoveValidationError);
    await expect(createMove(database, custom({ name: 'six-STEP' }))).rejects.toThrow(
      /already a move/,
    );
    await expect(
      updateMove(
        database,
        'bd-six-step',
        custom({ name: 'Six-step', prerequisiteIds: ['bd-two-step'] }),
      ),
    ).rejects.toThrow(/loop/);
  });

  it('removing a move stops it blocking the moves after it', async () => {
    await archiveMove(database, 'bd-six-step');
    const detail = await loadMoveDetail(database, 'bd-three-step');
    expect(detail!.prerequisites).toEqual([]);
  });
});

describe('practice log', () => {
  beforeEach(async () => {
    await ensureSeedMoves(database);
  });

  it('logs a session with moves and applies level changes', async () => {
    const practice = await savePractice(database, {
      localDate: '2026-11-28',
      durationMinutes: 45,
      notes: '  Drilled footwork  ',
      moveIds: ['bd-six-step', 'bd-ccs', 'bd-six-step'],
      levels: { 'bd-six-step': 3, 'bd-ccs': 0 },
    });

    const [logged] = await listPractices(database);
    expect(logged!.practice).toMatchObject({
      id: practice.id,
      durationMinutes: 45,
      notes: 'Drilled footwork',
    });
    expect(logged!.moves.map((m) => m.id).sort()).toEqual(['bd-ccs', 'bd-six-step']);

    const six = await loadMoveDetail(database, 'bd-six-step');
    expect(six!.move.level).toBe(3);
    expect(six!.practiceCount).toBe(1);
    expect(six!.lastPractised).toBe('2026-11-28');
    const kinds = (await database.activityLog.toArray()).map((a) => a.kind).sort();
    expect(kinds).toEqual(['move_level_changed', 'practice_logged']);
  });

  it('edits a session, replacing its moves, and deletes it', async () => {
    const practice = await savePractice(database, {
      localDate: '2026-11-27',
      durationMinutes: 30,
      notes: null,
      moveIds: ['bd-six-step'],
      levels: {},
    });
    await savePractice(
      database,
      {
        localDate: '2026-11-28',
        durationMinutes: 60,
        notes: null,
        moveIds: ['bd-ccs'],
        levels: {},
      },
      practice.id,
    );
    const [edited] = await listPractices(database);
    expect(edited!.practice).toMatchObject({ localDate: '2026-11-28', durationMinutes: 60 });
    expect(edited!.moves.map((m) => m.id)).toEqual(['bd-ccs']);
    expect((await loadMoveDetail(database, 'bd-six-step'))!.practiceCount).toBe(0);

    await deletePractice(database, practice.id);
    expect(await listPractices(database)).toEqual([]);
    expect((await loadMoveDetail(database, 'bd-ccs'))!.practiceCount).toBe(0);
  });

  it('rejects impossible durations and dates', async () => {
    const base = { notes: null, moveIds: [], levels: {} };
    await expect(
      savePractice(database, { ...base, localDate: '2026-11-28', durationMinutes: 0 }),
    ).rejects.toThrow(PracticeValidationError);
    await expect(
      savePractice(database, { ...base, localDate: '2026-02-30', durationMinutes: 20 }),
    ).rejects.toThrow(PracticeValidationError);
  });
});

describe('videos', () => {
  beforeEach(async () => {
    await ensureSeedMoves(database);
  });

  const clip = (size = 2048) => new Blob([new Uint8Array(size)], { type: 'video/mp4' });

  it('stores a clip with its thumbnail and frees the data on delete', async () => {
    const video = await addVideo(database, {
      moveId: 'bd-windmill',
      kind: 'attempt',
      file: clip(),
      recordedAt: 5000,
      durationSeconds: 12.5,
      thumbnail: new Blob([new Uint8Array(10)], { type: 'image/jpeg' }),
    });
    expect(video).toMatchObject({ sizeBytes: 2048, durationSeconds: 12.5 });
    // The in-memory test database can't clone a jsdom Blob faithfully, so check
    // the stored record rather than the Blob's own size.
    expect(await loadMediaBlob(database, video.fileId)).not.toBeNull();
    expect(await database.mediaFiles.get(video.fileId)).toMatchObject({
      sizeBytes: 2048,
      mimeType: 'video/mp4',
    });
    expect((await loadMoveDetail(database, 'bd-windmill'))!.videos).toHaveLength(1);

    await deleteVideo(database, video.id);
    expect(await loadVideo(database, video.id)).toBeNull();
    expect(await loadMediaBlob(database, video.fileId)).toBeNull();
    const file = await database.mediaFiles.get(video.fileId);
    expect(file).toMatchObject({ sizeBytes: 0 });
    expect(file!.deletedAt).not.toBeNull();
  });

  it('refuses files that are empty, too big or not video', async () => {
    const input = {
      moveId: 'bd-windmill',
      kind: 'attempt' as const,
      recordedAt: 1,
      durationSeconds: null,
      thumbnail: null,
    };
    await expect(addVideo(database, { ...input, file: new Blob([]) })).rejects.toThrow(VideoError);
    const huge = { size: MAX_VIDEO_BYTES + 1, type: 'video/mp4' } as Blob;
    await expect(addVideo(database, { ...input, file: huge })).rejects.toThrow(/300 MB/);
    await expect(
      addVideo(database, { ...input, file: new Blob(['x'], { type: 'image/png' }) }),
    ).rejects.toThrow(/not a video/);
  });

  it('picks the newest attempt and reference to compare', async () => {
    const add = (kind: 'attempt' | 'reference', recordedAt: number) =>
      addVideo(database, {
        moveId: 'bd-windmill',
        kind,
        file: clip(),
        recordedAt,
        durationSeconds: null,
        thumbnail: null,
      });
    const oldAttempt = await add('attempt', 1);
    const newAttempt = await add('attempt', 3);
    expect(comparisonPair([oldAttempt, newAttempt])!.map((v) => v.id)).toEqual([
      newAttempt.id,
      oldAttempt.id,
    ]);
    const reference = await add('reference', 2);
    expect(comparisonPair([oldAttempt, newAttempt, reference])!.map((v) => v.id)).toEqual([
      newAttempt.id,
      reference.id,
    ]);
    expect(comparisonPair([reference])).toBeNull();

    const detail = await loadVideo(database, newAttempt.id);
    expect(detail!.others.map((v) => v.id)).toEqual([reference.id, oldAttempt.id]);
  });
});
