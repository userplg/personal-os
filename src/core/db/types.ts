import type { LocalDate } from '@/core/lib/dates';

/**
 * Fields every syncable record has (see docs/03-database-design.md §1).
 * Timestamps are Unix milliseconds (UTC).
 */
export interface BaseRecord {
  id: string;
  createdAt: number;
  updatedAt: number;
  /** Soft delete: set instead of removing the record, so deletes can sync later. */
  deletedAt: number | null;
}

/** A single app setting. Values are validated by the settings schema when read. */
export interface SettingRecord {
  key: string;
  value: unknown;
  updatedAt: number;
}

export const MODULES = ['core', 'gym', 'tasks', 'food', 'goals', 'breakdance', 'learning'] as const;
export type ModuleName = (typeof MODULES)[number];

/** A significant event produced by a module, consumed by Goals & Progress and history views. */
export interface ActivityRecord extends BaseRecord {
  module: ModuleName;
  kind: string;
  entityType: string | null;
  entityId: string | null;
  occurredAt: number;
  localDate: LocalDate;
  value: number | null;
  metadata: Record<string, unknown> | null;
}
