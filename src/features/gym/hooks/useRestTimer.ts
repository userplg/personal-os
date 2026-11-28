import { useCallback, useSyncExternalStore } from 'react';

/**
 * Rest timer shared across gym screens. Stores the end time (not a countdown),
 * so it stays correct if the app is backgrounded or reopened. Foreground only:
 * a PWA can't notify when it ends while closed.
 */

export const DEFAULT_REST_SECONDS = 90;
const STORAGE_KEY = 'personal-os.gym.restTimer';

interface RestTimerState {
  endsAt: number;
  durationS: number;
}

let state: RestTimerState | null = readStored();
const listeners = new Set<() => void>();

function readStored(): RestTimerState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RestTimerState) : null;
  } catch {
    return null;
  }
}

function setState(next: RestTimerState | null) {
  state = next;
  try {
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable (private mode): the timer still works in memory.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRestTimer() {
  const timer = useSyncExternalStore(subscribe, () => state);

  const start = useCallback((durationS: number = DEFAULT_REST_SECONDS) => {
    setState({ endsAt: Date.now() + durationS * 1000, durationS });
  }, []);

  const adjust = useCallback((deltaS: number) => {
    if (!state) return;
    const endsAt = Math.max(Date.now(), state.endsAt + deltaS * 1000);
    setState({ endsAt, durationS: Math.max(1, state.durationS + deltaS) });
  }, []);

  const stop = useCallback(() => setState(null), []);

  return { timer, start, adjust, stop };
}
