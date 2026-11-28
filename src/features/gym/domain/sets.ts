/**
 * Pure gym calculations. No React, no database: plain data in, plain data out.
 */

/** The minimum a calculation needs to know about a set. */
export interface SetLike {
  setType: 'warmup' | 'working';
  weightKg: number | null;
  reps: number | null;
  durationS: number | null;
  completedAt: number | null;
}

/** Estimates are unreliable above this many reps, so they are not shown. */
export const MAX_REPS_FOR_ESTIMATE = 12;

/**
 * Estimated one-rep max using the Epley formula: weight × (1 + reps / 30).
 * A single rep is its own 1RM. Returns null when an estimate isn't meaningful.
 */
export function estimateOneRepMax(weightKg: number | null, reps: number | null): number | null {
  if (weightKg === null || reps === null || weightKg <= 0 || reps <= 0) return null;
  if (reps > MAX_REPS_FOR_ESTIMATE) return null;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

/** Completed working sets, the only ones that count towards stats and records. */
export function countedSets<T extends SetLike>(sets: readonly T[]): T[] {
  return sets.filter((set) => set.completedAt !== null && set.setType === 'working');
}

/** Total volume (weight × reps) of completed working sets, in kg. */
export function totalVolumeKg(sets: readonly SetLike[]): number {
  return countedSets(sets).reduce((sum, set) => sum + (set.weightKg ?? 0) * (set.reps ?? 0), 0);
}

/** Whether a set has the values its tracking type needs to be marked done. */
export function hasRequiredValues(
  set: Pick<SetLike, 'weightKg' | 'reps' | 'durationS'>,
  trackingType: 'weight_reps' | 'reps' | 'time',
): boolean {
  switch (trackingType) {
    case 'weight_reps':
      return set.weightKg !== null && set.reps !== null && set.reps > 0;
    case 'reps':
      return set.reps !== null && set.reps > 0;
    case 'time':
      return set.durationS !== null && set.durationS > 0;
  }
}
