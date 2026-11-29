import { describe, expect, it } from 'vitest';
import {
  blockingPrerequisites,
  createsCycle,
  formatBytes,
  formatClipLength,
  formatMinutes,
  indexMoves,
  isUnlocked,
  layoutBranch,
  progressByBranch,
  progressOf,
  suggestNext,
  summariseWeek,
  type DanceLevel,
  type TreeMove,
} from './index';

function move(id: string, overrides: Partial<TreeMove> & { level?: DanceLevel } = {}): TreeMove {
  return {
    id,
    name: id,
    branch: 'footwork',
    level: 0,
    prerequisiteIds: [],
    position: 0,
    ...overrides,
  };
}

describe('unlocking', () => {
  const sixStep = move('six', { level: 3 });
  const threeStep = move('three', { prerequisiteIds: ['six'], level: 1 });
  const twoStep = move('two', { prerequisiteIds: ['three'] });
  const index = indexMoves([sixStep, threeStep, twoStep]);

  it('unlocks a move once every prerequisite is clean (level 3)', () => {
    expect(isUnlocked(sixStep, index)).toBe(true);
    expect(isUnlocked(threeStep, index)).toBe(true);
    expect(isUnlocked(twoStep, index)).toBe(false);
    expect(blockingPrerequisites(twoStep, index).map((m) => m.id)).toEqual(['three']);
  });

  it('ignores prerequisites that were removed from the tree', () => {
    expect(isUnlocked(move('x', { prerequisiteIds: ['gone'] }), index)).toBe(true);
  });
});

describe('layoutBranch', () => {
  it('puts moves after their prerequisites and indents by depth', () => {
    const moves = [
      move('flow', { position: 0, prerequisiteIds: ['three', 'ccs'] }),
      move('three', { position: 2, prerequisiteIds: ['six'] }),
      move('six', { position: 3 }),
      move('ccs', { position: 1, prerequisiteIds: ['six'] }),
      move('toprock', { branch: 'toprock', level: 2 }),
      move('drop', { position: 4, prerequisiteIds: ['toprock'] }),
    ];
    const nodes = layoutBranch('footwork', moves);

    expect(nodes.map((n) => [n.move.id, n.depth])).toEqual([
      ['six', 0],
      ['three', 1],
      ['ccs', 1],
      ['flow', 2],
      ['drop', 0],
    ]);
    const drop = nodes.find((n) => n.move.id === 'drop')!;
    expect(drop.outsidePrerequisites.map((m) => m.id)).toEqual(['toprock']);
    expect(drop.unlocked).toBe(false);
  });

  it('survives a loop in the data without hanging', () => {
    const moves = [move('a', { prerequisiteIds: ['b'] }), move('b', { prerequisiteIds: ['a'] })];
    expect(layoutBranch('footwork', moves)).toHaveLength(2);
  });
});

describe('progress', () => {
  it('counts clean and battle-ready moves and the share of levels', () => {
    const progress = progressOf([move('a', { level: 5 }), move('b', { level: 3 }), move('c')]);
    expect(progress).toEqual({ moves: 3, clean: 2, mastered: 1, ratio: 8 / 15 });
    expect(progressOf([]).ratio).toBe(0);
  });

  it('splits progress by branch, including empty branches', () => {
    const byBranch = progressByBranch([move('a', { branch: 'power', level: 5 })]);
    expect(byBranch.get('power')!.ratio).toBe(1);
    expect(byBranch.get('toprock')!.moves).toBe(0);
    expect([...byBranch.keys()]).toEqual(['toprock', 'godowns', 'footwork', 'freezes', 'power']);
  });
});

describe('suggestNext', () => {
  it('suggests started moves first, closest to clean, then fresh unlocked ones', () => {
    const moves = [
      move('six', { level: 3, position: 0 }),
      move('three', { level: 1, position: 1, prerequisiteIds: ['six'] }),
      move('ccs', { level: 2, position: 2, prerequisiteIds: ['six'] }),
      move('kick', { position: 3, prerequisiteIds: ['six'] }),
      move('two', { position: 4, prerequisiteIds: ['three'] }),
      move('indian', { branch: 'toprock', position: 0 }),
    ];
    expect(suggestNext(moves).map((m) => m.id)).toEqual(['ccs', 'three', 'indian']);
  });

  it('suggests polishing clean moves once nothing unlocked is left to learn', () => {
    const moves = [move('a', { level: 5 }), move('b', { level: 4 }), move('c', { level: 3 })];
    expect(suggestNext(moves).map((m) => m.id)).toEqual(['c', 'b']);
  });
});

describe('createsCycle', () => {
  const index = indexMoves([
    move('six'),
    move('three', { prerequisiteIds: ['six'] }),
    move('two', { prerequisiteIds: ['three'] }),
  ]);

  it('spots a move that would end up needing itself', () => {
    expect(createsCycle('six', ['two'], index)).toBe(true);
    expect(createsCycle('six', ['six'], index)).toBe(true);
    expect(createsCycle('two', ['six'], index)).toBe(false);
  });
});

describe('formatting', () => {
  it('formats durations, clip lengths and sizes', () => {
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(60)).toBe('1 h');
    expect(formatMinutes(95)).toBe('1 h 35 min');
    expect(formatClipLength(7.4)).toBe('0:07');
    expect(formatClipLength(102)).toBe('1:42');
    expect(formatClipLength(null)).toBe('');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(14.2 * 1024 * 1024)).toBe('14.2 MB');
  });

  it('sums a week of practice', () => {
    const practices = [
      { localDate: '2026-11-22', durationMinutes: 99 },
      { localDate: '2026-11-23', durationMinutes: 30 },
      { localDate: '2026-11-29', durationMinutes: 45 },
      { localDate: '2026-11-30', durationMinutes: 99 },
    ];
    expect(summariseWeek(practices, '2026-11-23')).toEqual({ sessions: 2, minutes: 75 });
  });
});
