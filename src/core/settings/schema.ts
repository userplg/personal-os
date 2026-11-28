import { z } from 'zod';
import { CURRENCIES } from '@/core/lib/money';

/**
 * App settings. Each setting is stored as its own record, and any missing or
 * invalid value falls back to its default — so adding a setting never needs a migration.
 */
export const settingsSchema = z.object({
  weightUnit: z.enum(['kg', 'lb']).catch('kg'),
  currency: z.enum(CURRENCIES).catch('GBP'),
  weekStart: z.enum(['monday', 'sunday']).catch('monday'),
});

export type Settings = z.infer<typeof settingsSchema>;
export type SettingKey = keyof Settings;

export const DEFAULT_SETTINGS: Settings = settingsSchema.parse({});

/** Parses raw stored values into fully-typed settings, applying defaults. */
export function parseSettings(raw: Record<string, unknown>): Settings {
  return settingsSchema.parse(raw);
}

/** Validates a single setting value; throws if invalid. */
export function validateSetting<K extends SettingKey>(key: K, value: unknown): Settings[K] {
  const fieldSchema = settingsSchema.shape[key].removeCatch();
  return fieldSchema.parse(value) as Settings[K];
}
