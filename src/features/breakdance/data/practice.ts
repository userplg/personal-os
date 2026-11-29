import { recordActivity } from '@/core/activity';
import {
  newRecordBase,
  type DanceLevel,
  type DanceMoveRecord,
  type DancePracticeRecord,
  type PersonalOsDb,
} from '@/core/db';
import { isLocalDate, type LocalDate } from '@/core/lib/dates';
import { setMoveLevel } from './moves';

export const MAX_PRACTICE_MINUTES = 600;

export class PracticeValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PracticeValidationError';
  }
}

export interface PracticeInput {
  localDate: LocalDate;
  durationMinutes: number;
  notes: string | null;
  moveIds: string[];
  /** New levels for moves practised this session; unchanged levels are ignored. */
  levels: Record<string, DanceLevel>;
}

function validate(input: PracticeInput): number {
  if (!isLocalDate(input.localDate)) throw new PracticeValidationError('Choose a date.');
  const minutes = Math.round(input.durationMinutes);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > MAX_PRACTICE_MINUTES) {
    throw new PracticeValidationError(
      `Practice time must be 1 to ${MAX_PRACTICE_MINUTES} minutes.`,
    );
  }
  return minutes;
}

/**
 * Saves a practice session (new, or replacing `practiceId`'s details) with the
 * moves worked on, and applies any level changes made while logging it.
 */
export async function savePractice(
  database: PersonalOsDb,
  input: PracticeInput,
  practiceId: string | null = null,
): Promise<DancePracticeRecord> {
  const durationMinutes = validate(input);
  const notes = input.notes?.trim() || null;
  const moveIds = [...new Set(input.moveIds)];
  const now = Date.now();

  return database.transaction(
    'rw',
    [
      database.dancePractices,
      database.dancePracticeMoves,
      database.danceMoves,
      database.danceLevelChanges,
      database.activityLog,
    ],
    async () => {
      let practice: DancePracticeRecord;
      if (practiceId) {
        const existing = await database.dancePractices.get(practiceId);
        if (!existing || existing.deletedAt !== null) {
          throw new PracticeValidationError('Practice not found.');
        }
        practice = {
          ...existing,
          localDate: input.localDate,
          durationMinutes,
          notes,
          updatedAt: now,
        };
        await database.dancePractices.put(practice);
        await database.dancePracticeMoves
          .where('practiceId')
          .equals(practiceId)
          .modify({ deletedAt: now, updatedAt: now });
      } else {
        practice = { ...newRecordBase(now), localDate: input.localDate, durationMinutes, notes };
        await database.dancePractices.add(practice);
        await recordActivity(database, {
          module: 'breakdance',
          kind: 'practice_logged',
          entityType: 'dance_practice',
          entityId: practice.id,
          occurredAt: now,
          value: durationMinutes,
          metadata: { localDate: input.localDate, moves: moveIds.length },
        });
      }

      const moves = (await database.danceMoves.bulkGet(moveIds)).filter(
        (move): move is DanceMoveRecord => move !== undefined && move.deletedAt === null,
      );
      await database.dancePracticeMoves.bulkAdd(
        moves.map((move) => ({
          ...newRecordBase(now),
          practiceId: practice.id,
          moveId: move.id,
          localDate: input.localDate,
        })),
      );
      for (const move of moves) {
        const level = input.levels[move.id];
        if (level !== undefined) await setMoveLevel(database, move.id, level, now);
      }
      return practice;
    },
  );
}

export async function deletePractice(database: PersonalOsDb, practiceId: string): Promise<void> {
  const now = Date.now();
  await database.transaction(
    'rw',
    database.dancePractices,
    database.dancePracticeMoves,
    async () => {
      await database.dancePractices.update(practiceId, { deletedAt: now, updatedAt: now });
      await database.dancePracticeMoves
        .where('practiceId')
        .equals(practiceId)
        .modify({ deletedAt: now, updatedAt: now });
    },
  );
}

export interface PracticeWithMoves {
  practice: DancePracticeRecord;
  /** Moves worked on, including any since removed from the tree. */
  moves: DanceMoveRecord[];
}

async function attachMoves(
  database: PersonalOsDb,
  practices: DancePracticeRecord[],
): Promise<PracticeWithMoves[]> {
  const ids = practices.map((p) => p.id);
  const items = await database.dancePracticeMoves
    .where('practiceId')
    .anyOf(ids)
    .filter((item) => item.deletedAt === null)
    .toArray();
  const moves = await database.danceMoves.bulkGet([...new Set(items.map((i) => i.moveId))]);
  const moveById = new Map(
    moves
      .filter((m): m is DanceMoveRecord => m !== undefined && m.deletedAt === null)
      .map((m) => [m.id, m]),
  );
  return practices.map((practice) => ({
    practice,
    moves: items
      .filter((item) => item.practiceId === practice.id)
      .map((item) => moveById.get(item.moveId))
      .filter((move): move is DanceMoveRecord => move !== undefined),
  }));
}

/** Practice sessions, newest first. */
export async function listPractices(
  database: PersonalOsDb,
  limit?: number,
): Promise<PracticeWithMoves[]> {
  const all = (await database.dancePractices.toArray())
    .filter((p) => p.deletedAt === null)
    .sort((a, b) => b.localDate.localeCompare(a.localDate) || b.createdAt - a.createdAt);
  return attachMoves(database, limit === undefined ? all : all.slice(0, limit));
}

export async function loadPractice(
  database: PersonalOsDb,
  practiceId: string,
): Promise<PracticeWithMoves | null> {
  const practice = await database.dancePractices.get(practiceId);
  if (!practice || practice.deletedAt !== null) return null;
  const [withMoves] = await attachMoves(database, [practice]);
  return withMoves ?? null;
}
