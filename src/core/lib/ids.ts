import { v7 as uuidv7 } from 'uuid';

/**
 * Generates a new record id: a UUIDv7.
 * Created on the device (works offline), globally unique (safe to sync) and
 * time-ordered (new records sort after old ones, which keeps indexes efficient).
 */
export function newId(): string {
  return uuidv7();
}
