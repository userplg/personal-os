import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/core/db';
import { addDays, type LocalDate } from '@/core/lib/dates';
import { reportError } from '@/core/monitoring';
import { loadPack } from '../content/loadPack';
import type { ContentPack } from '../domain';
import { answerStats, listCompletions, listDueReviews } from './progress';

/*
 * Live queries: components re-render automatically whenever the data changes.
 * `undefined` means "still loading".
 */

/** The bundled lessons; undefined while the chunk loads, null if it failed. */
export function usePack(): ContentPack | null | undefined {
  const [pack, setPack] = useState<ContentPack | null | undefined>(undefined);
  useEffect(() => {
    let active = true;
    loadPack().then(
      (loaded) => active && setPack(loaded),
      (error: unknown) => {
        reportError(error);
        if (active) setPack(null);
      },
    );
    return () => {
      active = false;
    };
  }, []);
  return pack;
}

export function useCompletions() {
  return useLiveQuery(() => listCompletions(db), []);
}

export function useDueReviews(today: LocalDate) {
  return useLiveQuery(() => listDueReviews(db, today), [today]);
}

export function useAnswerStats(today: LocalDate, days = 30) {
  return useLiveQuery(() => answerStats(db, addDays(today, -(days - 1))), [today, days]);
}
