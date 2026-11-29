import type { ContentPack } from '../domain';

let pending: Promise<ContentPack> | null = null;

/**
 * Loads the lessons. They're in their own code chunk, so the main app stays
 * small; the service worker still precaches the chunk for offline use.
 * A failed load (e.g. offline before the first install) can be retried.
 */
export function loadPack(): Promise<ContentPack> {
  pending ??= import('./java')
    .then((module) => module.JAVA_PACK)
    .catch((error: unknown) => {
      pending = null;
      throw error;
    });
  return pending;
}
