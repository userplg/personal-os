import { newId } from '@/core/lib/ids';
import type { BaseRecord } from './types';

/** Creates the common fields for a new record. */
export function newRecordBase(now: number = Date.now()): BaseRecord {
  return { id: newId(), createdAt: now, updatedAt: now, deletedAt: null };
}
