import { newRecordBase, type ActivityRecord, type ModuleName, type PersonalOsDb } from '@/core/db';
import { toLocalDate } from '@/core/lib/dates';

export interface ActivityInput {
  module: ModuleName;
  /** What happened, in snake_case, e.g. 'workout_completed'. */
  kind: string;
  entityType?: string;
  entityId?: string;
  /** When it happened (Unix ms). Defaults to now. */
  occurredAt?: number;
  /** Optional numeric payload, e.g. total volume in kg or minutes practised. */
  value?: number;
  metadata?: Record<string, unknown>;
}

const KIND_PATTERN = /^[a-z][a-z0-9_]*$/;

/**
 * Records a significant event in the shared activity log. This is how modules
 * feed Goals & Progress without depending on each other.
 */
export async function recordActivity(
  database: PersonalOsDb,
  input: ActivityInput,
): Promise<ActivityRecord> {
  if (!KIND_PATTERN.test(input.kind)) {
    throw new Error(`Activity kind must be snake_case, got "${input.kind}"`);
  }
  const occurredAt = input.occurredAt ?? Date.now();
  const record: ActivityRecord = {
    ...newRecordBase(),
    module: input.module,
    kind: input.kind,
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    occurredAt,
    localDate: toLocalDate(occurredAt),
    value: input.value ?? null,
    metadata: input.metadata ?? null,
  };
  await database.activityLog.add(record);
  return record;
}
