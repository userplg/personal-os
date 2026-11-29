import { describe, expect, it } from 'vitest';
import type { LearningCompletionRecord } from '@/core/db';
import type { ContentPack, Topic } from './domain';
import { summariseLearningToday } from './today';

const TODAY = '2026-11-29';
const topic = (id: string) =>
  ({ id, title: `Topic ${id}`, summary: '', body: '', questions: [] }) as unknown as Topic;
const pack = { topics: [topic('a'), topic('b')] } as unknown as ContentPack;
const done = (topicId: string, localDate: string) =>
  ({ topicId, localDate, completedAt: 1, correct: 2, total: 3 }) as LearningCompletionRecord;

describe('learning today summary', () => {
  it("offers today's lesson with the streak", () => {
    const result = summariseLearningToday(pack, [done('a', '2026-11-28')], 0, TODAY);
    expect(result).toMatchObject({
      headline: 'Topic b',
      detail: 'Lesson 2 of 2 · about 5 min',
      to: '/learn/topics/b',
      action: 'Start',
    });
    expect(result.lines).toEqual([
      { label: 'Streak', value: '1 day' },
      { label: 'Reviews', value: 'None due' },
    ]);
  });

  it('sends to review once the lesson is done', () => {
    const result = summariseLearningToday(pack, [done('a', TODAY)], 4, TODAY);
    expect(result.headline).toBe("Today's lesson is done");
    expect(result.detail).toBe('Topic a · 2/3');
    expect(result.to).toBe('/learn/review');
  });

  it('copes with lessons that failed to load', () => {
    expect(summariseLearningToday(null, [], 0, TODAY).headline).toBe("Lessons couldn't load");
  });
});
