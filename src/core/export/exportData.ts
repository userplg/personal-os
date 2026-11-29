import type { PersonalOsDb } from '@/core/db';
import { toLocalDate } from '@/core/lib/dates';

export const EXPORT_FORMAT_VERSION = 1;

export interface DataExport {
  app: 'personal-os';
  formatVersion: number;
  appVersion: string;
  /** Dexie schema version the data came from. */
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

/**
 * Tables left out of the export: video files are far too large for a JSON file.
 * Their metadata (e.g. `danceVideos`) is still exported.
 */
export const TABLES_NOT_EXPORTED: readonly string[] = ['mediaFiles'];

/** Collects every table (except device-only files) into a single JSON-serialisable object. */
export async function buildExport(database: PersonalOsDb, appVersion: string): Promise<DataExport> {
  if (!database.isOpen()) await database.open();
  const tables: Record<string, unknown[]> = {};
  const exported = database.tables.filter((table) => !TABLES_NOT_EXPORTED.includes(table.name));
  await database.transaction('r', exported, async () => {
    for (const table of exported) {
      tables[table.name] = await table.toArray();
    }
  });
  return {
    app: 'personal-os',
    formatVersion: EXPORT_FORMAT_VERSION,
    appVersion,
    schemaVersion: database.verno,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function exportFileName(now: Date = new Date()): string {
  return `personal-os-export-${toLocalDate(now)}.json`;
}

export type ShareResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Saves the export. On iPhone this opens the share sheet ("Save to Files" → iCloud Drive);
 * elsewhere it falls back to a normal download.
 */
export async function saveExport(data: DataExport): Promise<ShareResult> {
  const fileName = exportFileName();
  const json = JSON.stringify(data, null, 2);
  const file = new File([json], fileName, { type: 'application/json' });

  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Personal OS export' });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      // Some browsers can't share files after all — fall through to download.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
  return 'downloaded';
}
