import { useLiveQuery } from 'dexie-react-hooks';
import { db, type WorkoutRecord } from '@/core/db';
import { formatRelativeDay, type LocalDate } from '@/core/lib/dates';
import type { TodaySummary } from '@/core/lib/today';
import { loadWorkoutHistory, type WorkoutSummary } from './data/queries';
import { getActiveWorkout } from './data/workouts';
import { formatDuration } from './domain';

const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

function describe({ workout, setCount }: WorkoutSummary): string {
  return [
    workout.name,
    `${setCount} ${setCount === 1 ? 'set' : 'sets'}`,
    formatDuration((workout.endedAt ?? workout.startedAt) - workout.startedAt),
  ].join(' · ');
}

/** The gym card on Home: a workout in progress, today's workout, or the last one. */
export function summariseGymToday(
  active: WorkoutRecord | null,
  last: WorkoutSummary | null,
  today: LocalDate,
): TodaySummary {
  if (active) {
    return {
      headline: 'Workout in progress',
      detail: `${active.name} · started ${timeFormat.format(active.startedAt)}`,
      to: `/gym/workouts/${active.id}/log`,
      action: 'Resume',
      live: true,
    };
  }
  if (last && last.workout.localDate === today) {
    return {
      headline: 'Trained today',
      detail: describe(last),
      to: `/gym/workouts/${last.workout.id}`,
      action: 'View',
    };
  }
  return {
    headline: 'No workout yet today',
    detail: last
      ? `Last: ${last.workout.name}, ${formatRelativeDay(last.workout.localDate, today)}`
      : 'Log your first workout',
    to: '/gym',
    action: 'Start',
  };
}

/** Live version of {@link summariseGymToday}; undefined while loading. */
export function useGymToday(today: LocalDate): TodaySummary | undefined {
  return useLiveQuery(async () => {
    const [active, history] = await Promise.all([getActiveWorkout(db), loadWorkoutHistory(db, 1)]);
    return summariseGymToday(active ?? null, history[0] ?? null, today);
  }, [today]);
}
