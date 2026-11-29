import { useLiveQuery } from 'dexie-react-hooks';
import { db, type DanceMoveRecord, type DancePracticeRecord } from '@/core/db';
import { addDays, startOfWeek, type LocalDate, type WeekStart } from '@/core/lib/dates';
import type { TodaySummary } from '@/core/lib/today';
import { listMoves } from './data/moves';
import { formatMinutes, progressOf, suggestNext, summariseWeek } from './domain';

/** The breakdance card on Home: today's practice or what to practise next. */
export function summariseDanceToday(
  moves: readonly DanceMoveRecord[],
  weekPractices: readonly DancePracticeRecord[],
  today: LocalDate,
  weekStart: LocalDate,
): TodaySummary {
  // The starter moves are added the first time the Dance tab opens.
  if (moves.length === 0) {
    return {
      headline: 'Start your skill tree',
      detail: 'Starter moves from toprock to power, unlocked as you progress',
      to: '/dance',
      action: 'Open',
    };
  }
  const week = summariseWeek(weekPractices, weekStart);
  const progress = progressOf(moves);
  const todays = weekPractices.filter((p) => p.localDate === today);
  const next = suggestNext(moves, 1)[0];
  const weekLine =
    week.sessions === 0
      ? 'No sessions yet this week'
      : `${week.sessions} ${week.sessions === 1 ? 'session' : 'sessions'} this week · ${formatMinutes(week.minutes)}`;

  return {
    headline:
      todays.length > 0
        ? `Practised today · ${formatMinutes(todays.reduce((sum, p) => sum + p.durationMinutes, 0))}`
        : next
          ? `Practise next: ${next.name}`
          : 'Log a practice',
    detail: `${weekLine} · ${progress.clean} of ${progress.moves} moves clean`,
    to: '/dance/practice/new',
    action: 'Log',
  };
}

/** Live version of {@link summariseDanceToday}; undefined while loading. */
export function useDanceToday(today: LocalDate, weekStart: WeekStart): TodaySummary | undefined {
  return useLiveQuery(async () => {
    const start = startOfWeek(today, weekStart);
    const [moves, practices] = await Promise.all([
      listMoves(db),
      db.dancePractices
        .where('localDate')
        .between(start, addDays(start, 6), true, true)
        .filter((p) => p.deletedAt === null)
        .toArray(),
    ]);
    return summariseDanceToday(moves, practices, today, start);
  }, [today, weekStart]);
}
