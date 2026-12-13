import { describe, expect, it } from 'vitest';
import { newRecordBase, type PersonalOsDb } from '@/core/db';
import { createTestDb } from '@/test/testDb';
import { buildExport, type DataExport } from './exportData';
import { countRecords, ImportError, importData, parseExport } from './importData';

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 11, 1);

/** A row in any table; Dexie stores whatever shape it's given. */
function row(id: string, createdAt: number, updatedAt: number, extra: object = {}) {
  return { ...newRecordBase(createdAt), id, updatedAt, ...extra };
}

async function exportOf(database: PersonalOsDb): Promise<DataExport> {
  return JSON.parse(JSON.stringify(await buildExport(database, '1.0.0'))) as DataExport;
}

const table = (database: PersonalOsDb, name: string) => database.table(name);

describe('parseExport', () => {
  it('reads an export made by this app', async () => {
    const database = createTestDb();
    await table(database, 'workouts').add(row('w1', T0, T0));
    const text = JSON.stringify(await buildExport(database, '1.0.0'));
    const data = parseExport(text, database.verno);
    expect(data.tables.workouts).toHaveLength(1);
    expect(countRecords(data)).toBe(1);
  });

  it('refuses files that are not exports, are damaged, or come from a newer app', () => {
    const base = { app: 'personal-os', formatVersion: 1, schemaVersion: 5, tables: {} };
    const bad = [
      'not json',
      '[]',
      JSON.stringify({ ...base, app: 'something-else' }),
      JSON.stringify({ ...base, schemaVersion: 6 }),
      JSON.stringify({ ...base, formatVersion: 2 }),
      JSON.stringify({ ...base, tables: { workouts: {} } }),
      JSON.stringify({ app: 'personal-os', tables: {} }),
    ];
    for (const text of bad) expect(() => parseExport(text, 5)).toThrow(ImportError);
    expect(parseExport(JSON.stringify({ ...base, schemaVersion: 3 }), 5).schemaVersion).toBe(3);
  });
});

describe('importData', () => {
  it('restores everything into a fresh install', async () => {
    const source = createTestDb();
    await table(source, 'workouts').bulkAdd([row('w1', T0, T0), row('w2', T0, T0 + DAY)]);
    await table(source, 'settings').put({ key: 'weightUnit', value: 'lb', updatedAt: T0 });
    const data = await exportOf(source);

    const target = createTestDb();
    const summary = await importData(target, data);
    expect(summary).toEqual({ added: 3, updated: 0, kept: 0, unknownTables: [] });
    expect(await table(target, 'workouts').count()).toBe(2);
    expect((await table(target, 'settings').get('weightUnit')).value).toBe('lb');
  });

  it('keeps the more recently edited copy of each record', async () => {
    const source = createTestDb();
    await table(source, 'workouts').bulkAdd([
      row('older-in-file', T0, T0 + DAY, { note: 'file' }),
      row('newer-in-file', T0, T0 + 3 * DAY, { note: 'file' }),
    ]);
    const data = await exportOf(source);

    const target = createTestDb();
    await table(target, 'workouts').bulkAdd([
      row('older-in-file', T0, T0 + 2 * DAY, { note: 'app' }),
      row('newer-in-file', T0, T0 + 2 * DAY, { note: 'app' }),
    ]);
    const summary = await importData(target, data);
    expect(summary).toMatchObject({ added: 0, updated: 1, kept: 1 });
    expect((await table(target, 'workouts').get('older-in-file')).note).toBe('app');
    expect((await table(target, 'workouts').get('newer-in-file')).note).toBe('file');
  });

  it('lets the file win over starter data a fresh install just re-created', async () => {
    const source = createTestDb();
    await table(source, 'danceMoves').add(row('seed-toprock', T0, T0 + DAY, { level: 3 }));
    const data = await exportOf(source);

    const target = createTestDb();
    const now = T0 + 10 * DAY; // the reinstall happens later, so the seed looks "newer"
    await table(target, 'danceMoves').add(row('seed-toprock', now, now, { level: 0 }));
    await importData(target, data);
    expect((await table(target, 'danceMoves').get('seed-toprock')).level).toBe(3);
  });

  it('carries deletions across, and is safe to run twice', async () => {
    const source = createTestDb();
    await table(source, 'recipes').add(row('r1', T0, T0 + 2 * DAY, { deletedAt: T0 + 2 * DAY }));
    const data = await exportOf(source);

    const target = createTestDb();
    await table(target, 'recipes').add(row('r1', T0, T0 + DAY));
    await importData(target, data);
    expect((await table(target, 'recipes').get('r1')).deletedAt).toBe(T0 + 2 * DAY);

    const again = await importData(target, data);
    expect(again).toMatchObject({ added: 0, updated: 0, kept: 1 });
  });

  it('ignores video files and reports tables it does not know', async () => {
    const target = createTestDb();
    const data: DataExport = {
      app: 'personal-os',
      formatVersion: 1,
      appVersion: '9.9.9',
      schemaVersion: target.verno,
      exportedAt: new Date(T0).toISOString(),
      tables: {
        mediaFiles: [row('f1', T0, T0)],
        futureThings: [row('x1', T0, T0)],
        workouts: [row('w1', T0, T0)],
      },
    };
    const summary = await importData(target, data);
    expect(summary).toEqual({ added: 1, updated: 0, kept: 0, unknownTables: ['futureThings'] });
    expect(await table(target, 'mediaFiles').count()).toBe(0);
  });

  it('refuses damaged records without importing anything', async () => {
    const target = createTestDb();
    const data: DataExport = {
      app: 'personal-os',
      formatVersion: 1,
      appVersion: '9.9.9',
      schemaVersion: target.verno,
      exportedAt: new Date(T0).toISOString(),
      tables: { workouts: [row('w1', T0, T0)], recipes: [{ title: 'no id' }] },
    };
    await expect(importData(target, data)).rejects.toThrow(ImportError);
    expect(await table(target, 'workouts').count()).toBe(0);
  });
});
