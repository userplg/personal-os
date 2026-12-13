import type { Table } from 'dexie';
import type { PersonalOsDb } from '@/core/db';
import { EXPORT_FORMAT_VERSION, TABLES_NOT_EXPORTED, type DataExport } from './exportData';

/**
 * Import: reads back a file made by Export data and **merges** it in.
 *
 * - Nothing is ever deleted. Soft deletes travel like any other edit
 *   (`deletedAt` is just a field), so a record deleted after the backup was
 *   made stays deleted if that edit is newer.
 * - Where both sides have the same record (same primary key), the more recently
 *   edited copy (`updatedAt`) wins. A local record that has never been edited
 *   (`createdAt === updatedAt`, e.g. starter exercises re-created by a fresh
 *   install) always gives way to the file's copy.
 * - Older exports are accepted: every schema version so far only added tables
 *   (no `upgrade()` transforms). If a future version reshapes records, import
 *   must apply the same transform to older files.
 */

export class ImportError extends Error {}

export interface ImportSummary {
  /** Records that weren't in the app. */
  added: number;
  /** Records replaced by a newer copy from the file. */
  updated: number;
  /** Records where the app's own copy was newer (or the same). */
  kept: number;
  /** Tables in the file this version of the app doesn't know (ignored). */
  unknownTables: string[];
}

type Row = Record<string, unknown>;

function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Checks that `text` is a Personal OS export this app can read. */
export function parseExport(text: string, currentSchemaVersion: number): DataExport {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ImportError("This file isn't a Personal OS export (it isn't valid JSON).");
  }
  if (!isRow(value) || value.app !== 'personal-os' || !isRow(value.tables)) {
    throw new ImportError("This file isn't a Personal OS export.");
  }
  const { formatVersion, schemaVersion } = value;
  if (typeof formatVersion !== 'number' || typeof schemaVersion !== 'number') {
    throw new ImportError("This export is missing its version, so it can't be read.");
  }
  if (formatVersion > EXPORT_FORMAT_VERSION || schemaVersion > currentSchemaVersion) {
    throw new ImportError(
      'This export comes from a newer version of the app. Update the app, then try again.',
    );
  }
  for (const [name, rows] of Object.entries(value.tables)) {
    if (!Array.isArray(rows)) throw new ImportError(`The "${name}" data in this file is damaged.`);
  }
  return value as unknown as DataExport;
}

/** How many records the file holds, for the confirmation message. */
export function countRecords(data: DataExport): number {
  return Object.values(data.tables).reduce((sum, rows) => sum + rows.length, 0);
}

function incomingWins(local: Row, incoming: Row): boolean {
  const localUpdated = typeof local.updatedAt === 'number' ? local.updatedAt : null;
  const incomingUpdated = typeof incoming.updatedAt === 'number' ? incoming.updatedAt : null;
  if (incomingUpdated === null) return false;
  if (localUpdated === null) return true;
  const untouched = typeof local.createdAt === 'number' && local.createdAt === localUpdated;
  if (untouched && incomingUpdated !== localUpdated) return true;
  return incomingUpdated > localUpdated;
}

/** Merges an export into the database, in one transaction (all or nothing). */
export async function importData(database: PersonalOsDb, data: DataExport): Promise<ImportSummary> {
  if (!database.isOpen()) await database.open();
  const tablesByName = new Map(database.tables.map((table) => [table.name, table]));
  const summary: ImportSummary = { added: 0, updated: 0, kept: 0, unknownTables: [] };

  const work: { table: Table; keyPath: string; rows: Row[] }[] = [];
  for (const [name, rows] of Object.entries(data.tables)) {
    const table = tablesByName.get(name);
    if (!table) {
      if (rows.length > 0) summary.unknownTables.push(name);
      continue;
    }
    if (TABLES_NOT_EXPORTED.includes(name)) continue;
    const keyPath = table.schema.primKey.keyPath;
    if (typeof keyPath !== 'string') continue; // no compound primary keys today
    const valid = rows.filter(
      (row): row is Row =>
        isRow(row) && (typeof row[keyPath] === 'string' || typeof row[keyPath] === 'number'),
    );
    if (valid.length !== rows.length) {
      throw new ImportError(`Some "${name}" records in this file are damaged.`);
    }
    work.push({ table, keyPath, rows: valid });
  }

  await database.transaction(
    'rw',
    work.map((item) => item.table),
    async () => {
      for (const { table, keyPath, rows } of work) {
        const existing = (await table.bulkGet(rows.map((row) => row[keyPath] as string))) as (
          Row | undefined
        )[];
        const winners: Row[] = [];
        rows.forEach((row, index) => {
          const local = existing[index];
          if (!local) {
            summary.added += 1;
            winners.push(row);
          } else if (incomingWins(local, row)) {
            summary.updated += 1;
            winners.push(row);
          } else {
            summary.kept += 1;
          }
        });
        if (winners.length > 0) await table.bulkPut(winners);
      }
    },
  );
  return summary;
}

/** Reads a picked file as text. */
export function readFileText(file: Blob): Promise<string> {
  if (typeof file.text === 'function') return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the file'));
    reader.readAsText(file);
  });
}
