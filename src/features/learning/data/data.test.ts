import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PersonalOsDb } from '@/core/db';
import { newId } from '@/core/lib/ids';
import { createTestDb } from '@/test/testDb';
import type { Question } from '../domain';
import {
  answerStats,
  completeLesson,
  listCompletions,
  listDueReviews,
  recordAnswer,
} from './progress';

let database: PersonalOsDb;

beforeEach(async () => {
  database = createTestDb();
  await database.open();
});

afterEach(async () => {
  vi.useRealTimers();
  await database.delete();
});

const question: Question = {
  id: 'java-test-1',
  type: 'mcq',
  prompt: 'Pick B',
  options: ['A', 'B', 'C'],
  answer: 1,
  explanation: 'B is the right answer here.',
};

/** Noon local time on a day, so the local date is unambiguous. */
const at = (day: string) => new Date(`${day}T12:00:00`).getTime();

describe('database upgrade', () => {
  it('upgrades a v4 database to v5 and keeps existing data', async () => {
    const name = `upgrade-${newId()}`;
    const v4 = new Dexie(name);
    v4.version(1).stores({
      settings: 'key',
      activityLog: 'id, [module+kind], occurredAt, localDate',
    });
    v4.version(2).stores({
      exercises: 'id, name',
      workouts: 'id, startedAt',
      workoutExercises: 'id, workoutId, exerciseId',
      sets: 'id, workoutExerciseId, workoutId, exerciseId',
    });
    v4.version(3).stores({
      recipes: 'id, title',
      ingredients: 'id, key',
      recipeIngredients: 'id, recipeId, ingredientId',
      mealPlanEntries: 'id, localDate',
      shoppingItems: 'id, weekStart',
      shoppingChecks: 'id, weekStart',
    });
    v4.version(4).stores({
      danceMoves: 'id, branch',
      danceLevelChanges: 'id, moveId, occurredAt',
      dancePractices: 'id, localDate',
      dancePracticeMoves: 'id, practiceId, moveId',
      danceVideos: 'id, moveId',
      mediaFiles: 'id',
    });
    await v4.table('danceMoves').put({ id: 'bd-six-step', name: 'Six-step', deletedAt: null });
    v4.close();

    const upgraded = new PersonalOsDb(name);
    await upgraded.open();
    expect(upgraded.verno).toBe(5);
    expect(await upgraded.danceMoves.get('bd-six-step')).toMatchObject({ name: 'Six-step' });
    expect(await upgraded.learningReviews.count()).toBe(0);
    await upgraded.delete();
  });
});

describe('answers and spaced review', () => {
  it('schedules a right answer 3 days out and a wrong one for tomorrow', async () => {
    expect(
      await recordAnswer(
        database,
        { question, topicId: 'java-test', choice: 1, mode: 'lesson' },
        at('2026-11-29'),
      ),
    ).toBe(true);
    expect(await database.learningReviews.get(question.id)).toMatchObject({
      box: 2,
      dueOn: '2026-12-02',
    });

    expect(
      await recordAnswer(
        database,
        { question, topicId: 'java-test', choice: 0, mode: 'review' },
        at('2026-12-02'),
      ),
    ).toBe(false);
    expect(await database.learningReviews.get(question.id)).toMatchObject({
      box: 1,
      dueOn: '2026-12-03',
    });
    expect(await database.learningAttempts.count()).toBe(2);
  });

  it('lists due questions, most overdue first', async () => {
    const other = { ...question, id: 'java-test-2' };
    await recordAnswer(
      database,
      { question, topicId: 'java-test', choice: 0, mode: 'lesson' },
      at('2026-11-20'),
    );
    await recordAnswer(
      database,
      { question: other, topicId: 'java-test', choice: 1, mode: 'lesson' },
      at('2026-11-25'),
    );

    expect(await listDueReviews(database, '2026-11-20')).toEqual([]);
    expect((await listDueReviews(database, '2026-11-21')).map((r) => r.id)).toEqual([
      'java-test-1',
    ]);
    expect((await listDueReviews(database, '2026-11-29')).map((r) => r.id)).toEqual([
      'java-test-1',
      'java-test-2',
    ]);
  });

  it('works out accuracy since a date', async () => {
    await recordAnswer(
      database,
      { question, topicId: 'java-test', choice: 1, mode: 'lesson' },
      at('2026-10-01'),
    );
    await recordAnswer(
      database,
      { question, topicId: 'java-test', choice: 1, mode: 'review' },
      at('2026-11-28'),
    );
    await recordAnswer(
      database,
      { question, topicId: 'java-test', choice: 2, mode: 'review' },
      at('2026-11-29'),
    );
    expect(await answerStats(database, '2026-10-31')).toEqual({ answered: 2, correct: 1 });
  });
});

describe('lesson completion', () => {
  it('records the day and score, and logs activity', async () => {
    await completeLesson(
      database,
      { topicId: 'java-records', correct: 2, total: 3 },
      at('2026-11-29'),
    );
    const [completion] = await listCompletions(database);
    expect(completion).toMatchObject({
      topicId: 'java-records',
      localDate: '2026-11-29',
      correct: 2,
    });
    const [activity] = await database.activityLog.toArray();
    expect(activity).toMatchObject({
      module: 'learning',
      kind: 'lesson_completed',
      entityId: 'java-records',
      value: 2,
    });
  });
});
