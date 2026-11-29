import { describe, expect, it } from 'vitest';
import type { DanceMoveRecord, DancePracticeRecord } from '@/core/db';
import { summariseDanceToday } from './today';

const TODAY = '2026-11-29';
const WEEK = '2026-11-23';

const move = (id: string, level: number, prerequisiteIds: string[] = []) =>
  ({
    id,
    name: id,
    branch: 'toprock',
    level,
    prerequisiteIds,
    position: 0,
  }) as unknown as DanceMoveRecord;
const practice = (localDate: string, durationMinutes: number) =>
  ({ localDate, durationMinutes }) as DancePracticeRecord;

describe('dance today summary', () => {
  const moves = [move('Indian step', 3), move('Salsa step', 1, ['Indian step'])];

  it('suggests the next move when not practised today', () => {
    const result = summariseDanceToday(moves, [practice('2026-11-25', 30)], TODAY, WEEK);
    expect(result.headline).toBe('Practise next: Salsa step');
    expect(result.detail).toBe('1 session this week · 30 min · 1 of 2 moves clean');
  });

  it("shows today's practice time", () => {
    const result = summariseDanceToday(moves, [practice(TODAY, 45)], TODAY, WEEK);
    expect(result.headline).toBe('Practised today · 45 min');
  });

  it('points to the tree before it has been opened', () => {
    expect(summariseDanceToday([], [], TODAY, WEEK)).toMatchObject({
      headline: 'Start your skill tree',
      to: '/dance',
    });
  });

  it('handles an empty week', () => {
    expect(summariseDanceToday(moves, [], TODAY, WEEK).detail).toMatch(
      /^No sessions yet this week/,
    );
  });
});
