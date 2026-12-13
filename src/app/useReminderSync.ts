import { useEffect } from 'react';
import { readReminderConfig } from '@/core/reminders/config';

/**
 * On launch and whenever the app comes back to the foreground, tells the
 * reminder server if today's lesson is already done (e.g. finished offline).
 * The database code loads lazily, so the app shell stays small.
 */
export function useReminderSync(): void {
  useEffect(() => {
    function sync() {
      if (document.visibilityState !== 'visible' || !readReminderConfig().enabled) return;
      void import('@/core/reminders').then(({ syncLearningDone }) => syncLearningDone());
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
}
