import { formatWeight, type WeightUnit } from '@/core/lib/units';
import { RECORD_LABELS, type RecordType, type RecordValue } from './domain';

interface SetValues {
  weightKg: number | null;
  reps: number | null;
  durationS: number | null;
}

/** "100 kg × 5", "12 reps", "60 s" or "–". */
export function describeSet(set: SetValues | undefined, unit: WeightUnit): string {
  if (!set) return '–';
  if (set.durationS !== null && set.reps === null) return `${set.durationS} s`;
  if (set.weightKg !== null && set.reps !== null)
    return `${formatWeight(set.weightKg, unit)} × ${set.reps}`;
  if (set.reps !== null) return `${set.reps} reps`;
  return '–';
}

/** The headline value of a record, e.g. "117.5 kg", "12 reps", "90 s". */
export function describeRecordValue(
  type: RecordType,
  record: RecordValue,
  unit: WeightUnit,
): string {
  switch (type) {
    case 'heaviest':
    case 'oneRepMax':
      return formatWeight(record.value, unit);
    case 'reps':
      return `${record.value} reps`;
    case 'duration':
      return `${record.value} s`;
  }
}

export function describeRecord(type: RecordType, record: RecordValue, unit: WeightUnit): string {
  return `${RECORD_LABELS[type]}: ${describeRecordValue(type, record, unit)}`;
}
