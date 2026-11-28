import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/core/db';
import { DEFAULT_SETTINGS, type SettingKey, type Settings } from './schema';
import { readSettings, updateSetting } from './repository';

/** Current settings, live-updating. Returns defaults until the first read completes. */
export function useSettings(): Settings {
  return useLiveQuery(() => readSettings(db), [], DEFAULT_SETTINGS);
}

export function useUpdateSetting() {
  return useCallback(<K extends SettingKey>(key: K, value: Settings[K]) => {
    return updateSetting(db, key, value);
  }, []);
}
