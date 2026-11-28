import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { addDays, isLocalDate, startOfWeek, toLocalDate, type LocalDate } from '@/core/lib/dates';
import { useSettings } from '@/core/settings';

/**
 * The week being viewed, kept in the URL (`?week=YYYY-MM-DD`) so Back and
 * links between food screens stay on the same week. Defaults to this week,
 * using the user's "week starts on" setting.
 */
export function useSelectedWeek() {
  const [params, setParams] = useSearchParams();
  const { weekStart: weekStartsOn } = useSettings();
  const thisWeek = startOfWeek(toLocalDate(), weekStartsOn);
  const raw = params.get('week');
  const weekStart: LocalDate = raw && isLocalDate(raw) ? startOfWeek(raw, weekStartsOn) : thisWeek;

  const goToWeek = useCallback(
    (offsetWeeks: number) => {
      const next = addDays(weekStart, offsetWeeks * 7);
      setParams(
        (current) => {
          const updated = new URLSearchParams(current);
          updated.set('week', next);
          return updated;
        },
        { replace: true },
      );
    },
    [weekStart, setParams],
  );

  const offset = Math.round(
    (new Date(`${weekStart}T00:00:00`).getTime() - new Date(`${thisWeek}T00:00:00`).getTime()) /
      (7 * 24 * 60 * 60 * 1000),
  );
  const relativeLabel =
    offset === 0 ? 'This week' : offset === 1 ? 'Next week' : offset === -1 ? 'Last week' : null;

  return { weekStart, thisWeek, goToWeek, relativeLabel };
}
