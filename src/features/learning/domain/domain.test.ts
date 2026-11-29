import { describe, expect, it } from 'vitest';
import {
  computeStreak,
  nextReview,
  optionOrder,
  parseInline,
  parseLesson,
  percent,
  pickTodaysTopic,
  type Topic,
} from './index';

const topic = (id: string): Topic => ({ id, title: id, summary: '', body: '', questions: [] });
const TOPICS = [topic('a'), topic('b'), topic('c')];
const done = (topicId: string, localDate: string, completedAt: number) => ({
  topicId,
  localDate,
  completedAt,
});

describe('pickTodaysTopic', () => {
  it('starts with the first lesson and moves to the next unfinished one', () => {
    expect(pickTodaysTopic(TOPICS, [], '2026-11-29')!.id).toBe('a');
    expect(pickTodaysTopic(TOPICS, [done('a', '2026-11-28', 1)], '2026-11-29')!.id).toBe('b');
  });

  it("keeps today's lesson once it's finished, so the day shows what you did", () => {
    expect(pickTodaysTopic(TOPICS, [done('a', '2026-11-29', 1)], '2026-11-29')!.id).toBe('a');
  });

  it('comes back round to the lesson finished longest ago when all are done', () => {
    const all = [
      done('b', '2026-11-01', 1),
      done('a', '2026-11-02', 2),
      done('c', '2026-11-03', 3),
    ];
    expect(pickTodaysTopic(TOPICS, all, '2026-11-29')!.id).toBe('b');
    expect(pickTodaysTopic([], [], '2026-11-29')).toBeNull();
  });
});

describe('computeStreak', () => {
  it('counts days in a row up to today', () => {
    expect(computeStreak(['2026-11-27', '2026-11-28', '2026-11-29'], '2026-11-29')).toEqual({
      current: 3,
      best: 3,
      doneToday: true,
    });
  });

  it("keeps yesterday's streak alive until today ends", () => {
    expect(computeStreak(['2026-11-27', '2026-11-28'], '2026-11-29')).toMatchObject({
      current: 2,
      doneToday: false,
    });
  });

  it('resets after a missed day but remembers the best run', () => {
    const dates = [
      '2026-11-01',
      '2026-11-02',
      '2026-11-03',
      '2026-11-04',
      '2026-11-27',
      '2026-11-27',
    ];
    expect(computeStreak(dates, '2026-11-29')).toEqual({ current: 0, best: 4, doneToday: false });
  });
});

describe('nextReview', () => {
  it('moves up a box when right and back to box 1 when wrong', () => {
    expect(nextReview(null, true, '2026-11-29')).toEqual({ box: 2, dueOn: '2026-12-02' });
    expect(nextReview(null, false, '2026-11-29')).toEqual({ box: 1, dueOn: '2026-11-30' });
    expect(nextReview(3, true, '2026-11-29')).toEqual({ box: 4, dueOn: '2026-12-13' });
    expect(nextReview(5, true, '2026-11-29')).toEqual({ box: 5, dueOn: '2026-12-29' });
    expect(nextReview(4, false, '2026-11-29')).toEqual({ box: 1, dueOn: '2026-11-30' });
  });
});

describe('optionOrder', () => {
  it('is a stable permutation per question', () => {
    const order = optionOrder('java-records-1', 4);
    expect([...order].sort()).toEqual([0, 1, 2, 3]);
    expect(optionOrder('java-records-1', 4)).toEqual(order);
  });

  it("doesn't always leave the first option first", () => {
    const firsts = Array.from({ length: 40 }, (_, i) => optionOrder(`q-${i}`, 4)[0]);
    expect(new Set(firsts).size).toBeGreaterThan(2);
    expect(firsts.filter((first) => first === 0).length).toBeLessThan(25);
  });

  it('works out percentages', () => {
    expect(percent(2, 3)).toBe(67);
    expect(percent(0, 0)).toBe(0);
  });
});

describe('lesson markdown', () => {
  it('splits inline code and bold from text', () => {
    expect(parseInline('Use `equals`, **not** ==.')).toEqual([
      { kind: 'text', text: 'Use ' },
      { kind: 'code', text: 'equals' },
      { kind: 'text', text: ', ' },
      { kind: 'bold', text: 'not' },
      { kind: 'text', text: ' ==.' },
    ]);
  });

  it('parses paragraphs, lists and code fences', () => {
    const blocks = parseLesson(
      'First line\ncontinues.\n\n- one\n- two\n\n```java\nint x = 1;\n\nint y = 2;\n```\nAfter.',
    );
    expect(blocks.map((b) => b.kind)).toEqual(['paragraph', 'list', 'code', 'paragraph']);
    expect(blocks[0]).toEqual({
      kind: 'paragraph',
      content: [{ kind: 'text', text: 'First line continues.' }],
    });
    expect(blocks[2]).toEqual({ kind: 'code', language: 'java', code: 'int x = 1;\n\nint y = 2;' });
  });
});
