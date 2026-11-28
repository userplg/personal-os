import type { PersonalOsDb } from '@/core/db';
import { parseSettings, validateSetting, type SettingKey, type Settings } from './schema';

export async function readSettings(database: PersonalOsDb): Promise<Settings> {
  const records = await database.settings.toArray();
  return parseSettings(Object.fromEntries(records.map((record) => [record.key, record.value])));
}

export async function updateSetting<K extends SettingKey>(
  database: PersonalOsDb,
  key: K,
  value: Settings[K],
): Promise<void> {
  const valid = validateSetting(key, value);
  await database.settings.put({ key, value: valid, updatedAt: Date.now() });
}
