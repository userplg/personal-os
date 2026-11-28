import { PersonalOsDb } from '@/core/db';
import { newId } from '@/core/lib/ids';

/** A fresh, isolated in-memory database for one test. */
export function createTestDb(): PersonalOsDb {
  return new PersonalOsDb(`test-${newId()}`);
}
