import { describe, expect, it } from 'vitest';
import type { WorkoutRecord } from '@/core/db';
import type { WorkoutSummary } from './data/queries';
import { summariseGymToday } from './today';

const TODAY = '2026-11-29';

function workout(overrides: Partial<WorkoutRecord> = {}): WorkoutRecord {
  return {
    id: 'w1',
    name: 'Push',
    templateId: null,
    startedAt: new Date(2026, 10, 29, 9, 5).getTime(),
    endedAt: new Date(2026, 10, 29, 10, 0).getTime(),
    localDate: TODAY,
    notes: null,
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
    ...overrides,
  } as WorkoutRecord;
}

const summary = (w: WorkoutRecord): WorkoutSummary => ({
  workout: w,
  exerciseNames: [],
  setCount: 12,
  volumeKg: 0,
});

describe('gym today summary', () => {
  it('puts a workout in progress first', () => {
    const active = workout({ endedAt: null });
    const result = summariseGymToday(active, summary(workout({ id: 'old' })), TODAY);
    expect(result).toMatchObject({
      headline: 'Workout in progress',
      detail: 'Push · started 09:05',
      to: '/gym/workouts/w1/log',
      live: true,
    });
  });

  it("shows today's finished workout", () => {
    const result = summariseGymToday(null, summary(workout()), TODAY);
    expect(result.headline).toBe('Trained today');
    expect(result.detail).toBe('Push · 12 sets · 55 min');
    expect(result.to).toBe('/gym/workouts/w1');
  });

  it('otherwise points to the last workout', () => {
    const result = summariseGymToday(null, summary(workout({ localDate: '2026-11-28' })), TODAY);
    expect(result.headline).toBe('No workout yet today');
    expect(result.detail).toBe('Last: Push, yesterday');
    expect(summariseGymToday(null, null, TODAY).detail).toBe('Log your first workout');
  });
});
