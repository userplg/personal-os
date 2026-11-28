import type { WorkoutSetRecord } from '@/core/db';

/** Labels sets "W" (warm-up) or 1, 2, 3… counting working sets only. */
export function setLabels(sets: readonly Pick<WorkoutSetRecord, 'setType'>[]): string[] {
  let working = 0;
  return sets.map((set) => (set.setType === 'warmup' ? 'W' : String(++working)));
}
