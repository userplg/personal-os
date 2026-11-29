import { recordActivity } from '@/core/activity';
import {
  DANCE_BRANCHES,
  newRecordBase,
  type DanceBranch,
  type DanceLevel,
  type DanceLevelChangeRecord,
  type DanceMoveRecord,
  type DanceVideoRecord,
  type PersonalOsDb,
} from '@/core/db';
import type { LocalDate } from '@/core/lib/dates';
import { createsCycle, dependentsOf, indexMoves } from '../domain';
import { SEED_MOVES } from './seedMoves';

const isLive = (move: DanceMoveRecord) => move.deletedAt === null && move.archivedAt === null;

/**
 * Adds any starter moves that aren't in the database yet. Idempotent: safe on
 * every launch, and never brings back a move you removed.
 */
export async function ensureSeedMoves(database: PersonalOsDb): Promise<number> {
  return database.transaction('rw', database.danceMoves, async () => {
    const existing = new Set(
      (await database.danceMoves.bulkGet(SEED_MOVES.map((seed) => seed.id)))
        .filter((record) => record !== undefined)
        .map((record) => record.id),
    );
    const now = Date.now();
    const missing: DanceMoveRecord[] = SEED_MOVES.map((seed, position) => ({ seed, position }))
      .filter(({ seed }) => !existing.has(seed.id))
      .map(({ seed, position }) => ({
        ...newRecordBase(now),
        id: seed.id,
        name: seed.name,
        branch: seed.branch,
        description: seed.description,
        prerequisiteIds: seed.prerequisiteIds,
        position,
        level: 0,
        isCustom: 0,
        notes: null,
        archivedAt: null,
      }));
    if (missing.length > 0) await database.danceMoves.bulkAdd(missing);
    return missing.length;
  });
}

/** Every move in the tree (not removed), in branch then tree position order. */
export async function listMoves(database: PersonalOsDb): Promise<DanceMoveRecord[]> {
  const all = await database.danceMoves.toArray();
  return all
    .filter(isLive)
    .sort(
      (a, b) =>
        DANCE_BRANCHES.indexOf(a.branch) - DANCE_BRANCHES.indexOf(b.branch) ||
        a.position - b.position,
    );
}

export interface MoveDetail {
  move: DanceMoveRecord;
  prerequisites: DanceMoveRecord[];
  /** Moves that need this one. */
  unlocks: DanceMoveRecord[];
  practiceCount: number;
  lastPractised: LocalDate | null;
  /** Newest first. */
  levelHistory: DanceLevelChangeRecord[];
  /** Newest first. */
  videos: DanceVideoRecord[];
}

export async function loadMoveDetail(
  database: PersonalOsDb,
  moveId: string,
): Promise<MoveDetail | null> {
  const move = await database.danceMoves.get(moveId);
  if (!move || move.deletedAt !== null) return null;
  const moves = await listMoves(database);
  const index = indexMoves(moves);

  const practised = await database.dancePracticeMoves
    .where('moveId')
    .equals(moveId)
    .filter((item) => item.deletedAt === null)
    .toArray();
  const levelHistory = await database.danceLevelChanges
    .where('moveId')
    .equals(moveId)
    .filter((change) => change.deletedAt === null)
    .toArray();
  const videos = await database.danceVideos
    .where('moveId')
    .equals(moveId)
    .filter((video) => video.deletedAt === null)
    .toArray();

  return {
    move,
    prerequisites: move.prerequisiteIds
      .map((id) => index.get(id))
      .filter((pre): pre is DanceMoveRecord => pre !== undefined),
    unlocks: dependentsOf(moveId, moves),
    practiceCount: new Set(practised.map((item) => item.practiceId)).size,
    lastPractised: practised.reduce<LocalDate | null>(
      (latest, item) => (latest === null || item.localDate > latest ? item.localDate : latest),
      null,
    ),
    levelHistory: levelHistory.sort((a, b) => b.occurredAt - a.occurredAt),
    videos: videos.sort((a, b) => b.recordedAt - a.recordedAt),
  };
}

/**
 * Sets a move's level, recording the change for the progress history and the
 * activity log. Does nothing if the level is unchanged.
 */
export async function setMoveLevel(
  database: PersonalOsDb,
  moveId: string,
  level: DanceLevel,
  now: number = Date.now(),
): Promise<void> {
  await database.transaction(
    'rw',
    [database.danceMoves, database.danceLevelChanges, database.activityLog],
    async () => {
      const move = await database.danceMoves.get(moveId);
      if (!move || move.deletedAt !== null) throw new Error('Move not found');
      if (move.level === level) return;
      await database.danceMoves.update(moveId, { level, updatedAt: now });
      await database.danceLevelChanges.add({
        ...newRecordBase(now),
        moveId,
        fromLevel: move.level,
        toLevel: level,
        occurredAt: now,
      });
      await recordActivity(database, {
        module: 'breakdance',
        kind: 'move_level_changed',
        entityType: 'dance_move',
        entityId: moveId,
        occurredAt: now,
        value: level,
        metadata: { fromLevel: move.level, name: move.name },
      });
    },
  );
}

export class MoveValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MoveValidationError';
  }
}

export interface MoveInput {
  name: string;
  branch: DanceBranch;
  description: string | null;
  prerequisiteIds: string[];
  notes: string | null;
}

const tidy = (text: string | null) => text?.trim().replace(/\s+/g, ' ') || null;
const tidyMultiline = (text: string | null) => text?.trim() || null;

async function validate(
  database: PersonalOsDb,
  input: MoveInput,
  moveId: string | null,
): Promise<{ name: string; prerequisiteIds: string[] }> {
  const name = tidy(input.name);
  if (!name) throw new MoveValidationError('Give the move a name.');
  if (!DANCE_BRANCHES.includes(input.branch)) throw new MoveValidationError('Choose a branch.');

  const moves = await listMoves(database);
  const clash = moves.find(
    (move) => move.id !== moveId && move.name.toLowerCase() === name.toLowerCase(),
  );
  if (clash) throw new MoveValidationError(`There's already a move called "${clash.name}".`);

  const index = indexMoves(moves);
  const prerequisiteIds = [...new Set(input.prerequisiteIds)].filter(
    (id) => id !== moveId && index.has(id),
  );
  if (moveId && createsCycle(moveId, prerequisiteIds, index)) {
    throw new MoveValidationError(
      'That would make a loop: one of those moves already needs this one.',
    );
  }
  return { name, prerequisiteIds };
}

async function nextPosition(database: PersonalOsDb, branch: DanceBranch): Promise<number> {
  const inBranch = await database.danceMoves.where('branch').equals(branch).toArray();
  return inBranch.reduce((max, move) => Math.max(max, move.position), -1) + 1;
}

/** Adds your own move to the tree, at the end of its branch, at level 0. */
export async function createMove(
  database: PersonalOsDb,
  input: MoveInput,
): Promise<DanceMoveRecord> {
  const { name, prerequisiteIds } = await validate(database, input, null);
  const record: DanceMoveRecord = {
    ...newRecordBase(),
    name,
    branch: input.branch,
    description: tidyMultiline(input.description),
    prerequisiteIds,
    position: await nextPosition(database, input.branch),
    level: 0,
    isCustom: 1,
    notes: tidyMultiline(input.notes),
    archivedAt: null,
  };
  await database.danceMoves.add(record);
  return record;
}

/** Edits a move (starter or your own). Moving it to another branch puts it at the end. */
export async function updateMove(
  database: PersonalOsDb,
  moveId: string,
  input: MoveInput,
): Promise<void> {
  const existing = await database.danceMoves.get(moveId);
  if (!existing || existing.deletedAt !== null) throw new MoveValidationError('Move not found.');
  const { name, prerequisiteIds } = await validate(database, input, moveId);
  await database.danceMoves.update(moveId, {
    name,
    branch: input.branch,
    description: tidyMultiline(input.description),
    prerequisiteIds,
    notes: tidyMultiline(input.notes),
    position:
      input.branch === existing.branch
        ? existing.position
        : await nextPosition(database, input.branch),
    updatedAt: Date.now(),
  });
}

/**
 * Removes a move from the tree. Its practice history and videos are kept, and
 * moves that needed it no longer wait for it.
 */
export async function archiveMove(database: PersonalOsDb, moveId: string): Promise<void> {
  const now = Date.now();
  await database.danceMoves.update(moveId, { archivedAt: now, updatedAt: now });
}
