import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { PersonalOsDb } from '@/core/db';
import { recordActivity } from '@/core/activity';
import { buildExport, exportFileName } from '@/core/export';
import { DEFAULT_SETTINGS, readSettings, updateSetting } from '@/core/settings';
import { createTestDb } from '@/test/testDb';

let database: PersonalOsDb;

beforeEach(async () => {
  database = createTestDb();
  await database.open();
});

afterEach(async () => {
  await database.delete();
});

describe('database', () => {
  it('opens at the current schema version with all tables', () => {
    expect(database.verno).toBe(5);
    expect(database.tables.map((table) => table.name).sort()).toEqual([
      'activityLog',
      'danceLevelChanges',
      'danceMoves',
      'dancePracticeMoves',
      'dancePractices',
      'danceVideos',
      'exercises',
      'ingredients',
      'learningAttempts',
      'learningCompletions',
      'learningReviews',
      'mealPlanEntries',
      'mediaFiles',
      'recipeIngredients',
      'recipes',
      'sets',
      'settings',
      'shoppingChecks',
      'shoppingItems',
      'workoutExercises',
      'workouts',
    ]);
  });
});

describe('settings', () => {
  it('returns the agreed defaults when nothing is stored', async () => {
    expect(await readSettings(database)).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS).toEqual({
      weightUnit: 'kg',
      currency: 'GBP',
      weekStart: 'monday',
    });
  });

  it('persists updated settings', async () => {
    await updateSetting(database, 'weightUnit', 'lb');
    await updateSetting(database, 'weekStart', 'sunday');
    const settings = await readSettings(database);
    expect(settings.weightUnit).toBe('lb');
    expect(settings.weekStart).toBe('sunday');
    expect(settings.currency).toBe('GBP');
  });

  it('rejects invalid values', async () => {
    // @ts-expect-error — deliberately invalid
    await expect(updateSetting(database, 'weightUnit', 'stone')).rejects.toThrow();
  });

  it('falls back to defaults for corrupted stored values', async () => {
    await database.settings.put({ key: 'currency', value: 'XYZ', updatedAt: Date.now() });
    expect((await readSettings(database)).currency).toBe('GBP');
  });
});

describe('activity log', () => {
  it('records an activity with derived fields', async () => {
    const occurredAt = new Date(2026, 10, 28, 18, 30).getTime();
    const record = await recordActivity(database, {
      module: 'gym',
      kind: 'workout_completed',
      entityType: 'workout',
      entityId: 'abc',
      occurredAt,
      value: 5250,
    });
    expect(record.localDate).toBe('2026-11-28');
    expect(record.deletedAt).toBeNull();
    const stored = await database.activityLog.get(record.id);
    expect(stored).toEqual(record);
    const byKind = await database.activityLog
      .where('[module+kind]')
      .equals(['gym', 'workout_completed'])
      .count();
    expect(byKind).toBe(1);
  });

  it('rejects kinds that are not snake_case', async () => {
    await expect(
      recordActivity(database, { module: 'gym', kind: 'Workout Completed' }),
    ).rejects.toThrow(/snake_case/);
  });
});

describe('export', () => {
  it('includes every table and metadata', async () => {
    await updateSetting(database, 'currency', 'EUR');
    await recordActivity(database, { module: 'core', kind: 'test_event' });

    const data = await buildExport(database, '9.9.9');

    expect(data.app).toBe('personal-os');
    expect(data.appVersion).toBe('9.9.9');
    expect(data.schemaVersion).toBe(5);
    expect(Object.keys(data.tables)).toEqual(
      expect.arrayContaining(['activityLog', 'settings', 'workouts', 'sets']),
    );
    expect(data.tables.settings).toHaveLength(1);
    expect(data.tables.activityLog).toHaveLength(1);
    expect(() => JSON.parse(JSON.stringify(data))).not.toThrow();
    expect(Object.keys(data.tables)).toContain('danceVideos');
    expect(Object.keys(data.tables)).not.toContain('mediaFiles');
  });

  it('names files by local date', () => {
    expect(exportFileName(new Date(2026, 10, 28))).toBe('personal-os-export-2026-11-28.json');
  });
});
