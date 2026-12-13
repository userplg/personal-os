import { useSyncExternalStore } from 'react';

/**
 * Light or dark theme, chosen per device ('system' follows the device).
 *
 * Kept in localStorage rather than the settings table on purpose: it must be
 * known before the first paint (no flash of the wrong theme), it is a
 * per-device preference (a dark phone and a light PC are both reasonable),
 * and reading it doesn't pull the database into the app shell.
 */
export type Appearance = 'system' | 'light' | 'dark';

const KEY = 'personal-os.appearance';
const CHANGE_EVENT = 'personal-os:appearance';
const DARK_QUERY = '(prefers-color-scheme: dark)';

export function readAppearance(): Appearance {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

export function setAppearance(value: Appearance): void {
  try {
    if (value === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, value);
  } catch {
    // Private mode or storage disabled: the choice lasts until reload.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange); // other tabs
  const query = typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null;
  query?.addEventListener('change', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
    query?.removeEventListener('change', onChange);
  };
}

/** The stored choice ('system', 'light' or 'dark'), live. */
export function useAppearance(): Appearance {
  return useSyncExternalStore(subscribe, readAppearance, () => 'system');
}

function systemPrefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches;
}

/** Whether the dark theme should show now, live: the choice, or the device's mode. */
export function useIsDark(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => {
      const choice = readAppearance();
      return choice === 'dark' || (choice === 'system' && systemPrefersDark());
    },
    () => false,
  );
}
