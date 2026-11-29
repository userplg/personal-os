/*
 * Domain code is pure TypeScript and doesn't import the database, so it keeps
 * its own copy of these values. data.test.ts checks they match core/db.
 */

/** Branches in display order (same as DANCE_BRANCHES in core/db). */
export const BRANCH_ORDER = ['toprock', 'godowns', 'footwork', 'freezes', 'power'] as const;
export type DanceBranch = (typeof BRANCH_ORDER)[number];
export type DanceLevel = 0 | 1 | 2 | 3 | 4 | 5;

/** A prerequisite must reach this level ("Clean") to unlock what follows it. */
export const UNLOCK_LEVEL = 3;

/** The parts of a move the tree logic needs (a DanceMoveRecord fits). */
export interface TreeMove {
  id: string;
  name: string;
  branch: DanceBranch;
  level: DanceLevel;
  prerequisiteIds: readonly string[];
  position: number;
}

export type MoveIndex<T extends TreeMove = TreeMove> = ReadonlyMap<string, T>;

export function indexMoves<T extends TreeMove>(moves: readonly T[]): Map<string, T> {
  return new Map(moves.map((move) => [move.id, move]));
}

/**
 * Prerequisites that are not yet at the unlock level. A prerequisite that is no
 * longer in the tree (removed) doesn't block anything.
 */
export function blockingPrerequisites<T extends TreeMove>(
  move: TreeMove,
  index: MoveIndex<T>,
): T[] {
  return move.prerequisiteIds
    .map((id) => index.get(id))
    .filter((pre): pre is T => pre !== undefined && pre.level < UNLOCK_LEVEL);
}

/** A move is unlocked once every prerequisite is at least "Clean" (level 3). */
export function isUnlocked(move: TreeMove, index: MoveIndex): boolean {
  return blockingPrerequisites(move, index).length === 0;
}

export interface TreeNode<T extends TreeMove> {
  move: T;
  /** Steps from the branch's root, counting prerequisites in the same branch only. */
  depth: number;
  unlocked: boolean;
  /** Prerequisites in other branches, shown as "after …". */
  outsidePrerequisites: T[];
}

/**
 * Orders one branch for display: every move comes after its prerequisites in the
 * same branch, ties broken by position. Depth drives the indentation in the tree.
 */
export function layoutBranch<T extends TreeMove>(
  branch: DanceBranch,
  moves: readonly T[],
): TreeNode<T>[] {
  const index = indexMoves(moves);
  const inBranch = moves
    .filter((move) => move.branch === branch)
    .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name));
  const branchIds = new Set(inBranch.map((move) => move.id));

  const depthById = new Map<string, number>();
  const depthOf = (move: T, visiting: Set<string>): number => {
    const known = depthById.get(move.id);
    if (known !== undefined) return known;
    if (visiting.has(move.id)) return 0; // a cycle slipped in; don't loop forever
    visiting.add(move.id);
    let depth = 0;
    for (const id of move.prerequisiteIds) {
      const pre = index.get(id);
      if (pre && branchIds.has(id)) depth = Math.max(depth, depthOf(pre, visiting) + 1);
    }
    visiting.delete(move.id);
    depthById.set(move.id, depth);
    return depth;
  };

  const ordered: T[] = [];
  const placed = new Set<string>();
  const place = (move: T, visiting: Set<string>) => {
    if (placed.has(move.id) || visiting.has(move.id)) return;
    visiting.add(move.id);
    for (const id of move.prerequisiteIds) {
      const pre = index.get(id);
      if (pre && branchIds.has(id)) place(pre, visiting);
    }
    visiting.delete(move.id);
    placed.add(move.id);
    ordered.push(move);
  };
  for (const move of inBranch) place(move, new Set());

  return ordered.map((move) => ({
    move,
    depth: depthOf(move, new Set()),
    unlocked: isUnlocked(move, index),
    outsidePrerequisites: move.prerequisiteIds
      .filter((id) => !branchIds.has(id))
      .map((id) => index.get(id))
      .filter((pre): pre is T => pre !== undefined),
  }));
}

export interface Progress {
  moves: number;
  /** Moves at "Clean" (3) or above. */
  clean: number;
  /** Moves at "Battle-ready" (5). */
  mastered: number;
  /** Sum of levels as a share of the maximum, 0–1. */
  ratio: number;
}

export function progressOf(moves: readonly TreeMove[]): Progress {
  const total = moves.reduce((sum, move) => sum + move.level, 0);
  return {
    moves: moves.length,
    clean: moves.filter((move) => move.level >= UNLOCK_LEVEL).length,
    mastered: moves.filter((move) => move.level === 5).length,
    ratio: moves.length === 0 ? 0 : total / (moves.length * 5),
  };
}

export function progressByBranch(moves: readonly TreeMove[]): Map<DanceBranch, Progress> {
  return new Map(
    BRANCH_ORDER.map((branch) => [
      branch,
      progressOf(moves.filter((move) => move.branch === branch)),
    ]),
  );
}

/**
 * What to practise next: unlocked moves that aren't clean yet, the ones you've
 * started first (closest to clean first), then fresh ones in tree order. Once
 * everything unlocked is clean, suggests moves still short of battle-ready.
 */
export function suggestNext<T extends TreeMove>(moves: readonly T[], limit = 3): T[] {
  const index = indexMoves(moves);
  const branchOrder = (move: TreeMove) => BRANCH_ORDER.indexOf(move.branch);
  const treeOrder = (a: TreeMove, b: TreeMove) =>
    branchOrder(a) - branchOrder(b) || a.position - b.position;
  const unlocked = moves.filter((move) => isUnlocked(move, index));

  const learning = unlocked
    .filter((move) => move.level < UNLOCK_LEVEL)
    .sort((a, b) => {
      const aStarted = a.level > 0 ? 0 : 1;
      const bStarted = b.level > 0 ? 0 : 1;
      return aStarted - bStarted || b.level - a.level || treeOrder(a, b);
    });
  if (learning.length >= limit) return learning.slice(0, limit);

  const polishing = unlocked
    .filter((move) => move.level >= UNLOCK_LEVEL && move.level < 5)
    .sort((a, b) => a.level - b.level || treeOrder(a, b));
  return [...learning, ...polishing].slice(0, limit);
}

/** Moves that list `moveId` as a prerequisite (what this move leads to). */
export function dependentsOf<T extends TreeMove>(moveId: string, moves: readonly T[]): T[] {
  return moves.filter((move) => move.prerequisiteIds.includes(moveId));
}

/**
 * True if giving `moveId` these prerequisites would make a loop (a move that,
 * through its prerequisites, requires itself).
 */
export function createsCycle(
  moveId: string,
  prerequisiteIds: readonly string[],
  index: MoveIndex,
): boolean {
  const seen = new Set<string>();
  const stack = [...prerequisiteIds];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (id === moveId) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...(index.get(id)?.prerequisiteIds ?? []));
  }
  return false;
}
