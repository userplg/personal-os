import { useSyncExternalStore } from 'react';

/**
 * This device's reminder settings, in localStorage (like appearance): they
 * belong to the device (each phone has its own push subscription), and the
 * reminder key is a credential for the server, so it stays out of the
 * database and out of exports.
 */
export interface ReminderConfig {
  /** Daily learning reminders are on for this device. */
  enabled: boolean;
  /** The key the Worker expects (its `REMINDER_TOKEN` secret). */
  token: string | null;
  /** The last day whose finished lesson the server was told about. */
  reportedDate: string | null;
}

const KEY = 'personal-os.reminders';
const CHANGE_EVENT = 'personal-os:reminders';
const DEFAULT: ReminderConfig = { enabled: false, token: null, reportedDate: null };

let cachedRaw: string | null = null;
let cached: ReminderConfig = DEFAULT;

export function readReminderConfig(): ReminderConfig {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return DEFAULT;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const value = raw ? (JSON.parse(raw) as Partial<ReminderConfig>) : {};
    cached = {
      enabled: value.enabled === true,
      token: typeof value.token === 'string' && value.token ? value.token : null,
      reportedDate: typeof value.reportedDate === 'string' ? value.reportedDate : null,
    };
  } catch {
    cached = DEFAULT;
  }
  return cached;
}

export function updateReminderConfig(change: Partial<ReminderConfig>): void {
  const next = { ...readReminderConfig(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage disabled: nothing we can keep.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** This device's reminder settings, live. */
export function useReminderConfig(): ReminderConfig {
  return useSyncExternalStore(subscribe, readReminderConfig, () => DEFAULT);
}
