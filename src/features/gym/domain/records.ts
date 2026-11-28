import { countedSets, estimateOneRepMax, type SetLike } from './sets';

export type RecordType = 'heaviest' | 'oneRepMax' | 'reps' | 'duration';

export interface RecordValue {
  value: number;
  /** For context, e.g. "100 kg × 5" behind an estimated 1RM. */
  weightKg: number | null;
  reps: number | null;
}

export type PersonalRecords = Partial<Record<RecordType, RecordValue>>;

export const RECORD_LABELS: Record<RecordType, string> = {
  heaviest: 'Heaviest weight',
  oneRepMax: 'Estimated 1RM',
  reps: 'Most reps',
  duration: 'Longest hold',
};

function better(current: RecordValue | undefined, candidate: RecordValue): RecordValue {
  return current === undefined || candidate.value > current.value ? candidate : current;
}

/** Best values across a set history. Only completed working sets count. */
export function computePersonalRecords(sets: readonly SetLike[]): PersonalRecords {
  const records: PersonalRecords = {};
  for (const set of countedSets(sets)) {
    const context = { weightKg: set.weightKg, reps: set.reps };
    if (set.weightKg !== null && set.weightKg > 0 && set.reps !== null && set.reps > 0) {
      records.heaviest = better(records.heaviest, { value: set.weightKg, ...context });
    }
    const oneRepMax = estimateOneRepMax(set.weightKg, set.reps);
    if (oneRepMax !== null) {
      records.oneRepMax = better(records.oneRepMax, { value: oneRepMax, ...context });
    }
    if (set.reps !== null && set.reps > 0) {
      records.reps = better(records.reps, { value: set.reps, ...context });
    }
    if (set.durationS !== null && set.durationS > 0) {
      records.duration = better(records.duration, { value: set.durationS, ...context });
    }
  }
  return records;
}

/**
 * Records beaten in `sessionSets` compared with all earlier history.
 * A first-ever session sets no records, so a new exercise isn't flooded with "PRs".
 */
export function findNewRecords(
  previousSets: readonly SetLike[],
  sessionSets: readonly SetLike[],
): PersonalRecords {
  const before = computePersonalRecords(previousSets);
  if (Object.keys(before).length === 0) return {};
  const session = computePersonalRecords(sessionSets);
  const beaten: PersonalRecords = {};
  for (const type of Object.keys(session) as RecordType[]) {
    const now = session[type];
    const old = before[type];
    if (now && old && now.value > old.value + 1e-9) beaten[type] = now;
  }
  return beaten;
}
