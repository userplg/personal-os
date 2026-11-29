import { recordActivity } from '@/core/activity';
import {
  newRecordBase,
  type LearningCompletionRecord,
  type LearningMode,
  type LearningReviewRecord,
  type PersonalOsDb,
} from '@/core/db';
import { toLocalDate, type LocalDate } from '@/core/lib/dates';
import { nextReview, type Question } from '../domain';

/**
 * Records an answer and moves the question to its next spaced-review box.
 * Returns whether the answer was right.
 */
export async function recordAnswer(
  database: PersonalOsDb,
  input: { question: Question; topicId: string; choice: number; mode: LearningMode },
  now: number = Date.now(),
): Promise<boolean> {
  const { question, topicId, choice, mode } = input;
  const correct = choice === question.answer;
  const today = toLocalDate(now);

  await database.transaction(
    'rw',
    database.learningAttempts,
    database.learningReviews,
    async () => {
      await database.learningAttempts.add({
        ...newRecordBase(now),
        questionId: question.id,
        topicId,
        localDate: today,
        answeredAt: now,
        choice,
        correct,
        mode,
      });
      const existing = await database.learningReviews.get(question.id);
      const live = existing && existing.deletedAt === null ? existing : null;
      const { box, dueOn } = nextReview(live?.box ?? null, correct, today);
      const review: LearningReviewRecord = {
        ...(live ?? newRecordBase(now)),
        id: question.id,
        questionId: question.id,
        topicId,
        box,
        dueOn,
        lastAnsweredAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      await database.learningReviews.put(review);
    },
  );
  return correct;
}

/** Marks a lesson finished (its quiz done) today, and logs it as activity. */
export async function completeLesson(
  database: PersonalOsDb,
  input: { topicId: string; correct: number; total: number },
  now: number = Date.now(),
): Promise<LearningCompletionRecord> {
  const record: LearningCompletionRecord = {
    ...newRecordBase(now),
    topicId: input.topicId,
    localDate: toLocalDate(now),
    completedAt: now,
    correct: input.correct,
    total: input.total,
  };
  await database.transaction('rw', database.learningCompletions, database.activityLog, async () => {
    await database.learningCompletions.add(record);
    await recordActivity(database, {
      module: 'learning',
      kind: 'lesson_completed',
      entityType: 'learning_topic',
      entityId: input.topicId,
      occurredAt: now,
      value: input.correct,
      metadata: { total: input.total },
    });
  });
  return record;
}

export async function listCompletions(database: PersonalOsDb): Promise<LearningCompletionRecord[]> {
  const all = await database.learningCompletions.toArray();
  return all.filter((c) => c.deletedAt === null).sort((a, b) => a.completedAt - b.completedAt);
}

/** Questions due for review on or before `today`, most overdue and least known first. */
export async function listDueReviews(
  database: PersonalOsDb,
  today: LocalDate,
): Promise<LearningReviewRecord[]> {
  const due = await database.learningReviews
    .where('dueOn')
    .belowOrEqual(today)
    .filter((review) => review.deletedAt === null)
    .toArray();
  return due.sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.box - b.box);
}

export interface AnswerStats {
  answered: number;
  correct: number;
}

/** Answers given on or after `since` (for "accuracy, last 30 days"). */
export async function answerStats(database: PersonalOsDb, since: LocalDate): Promise<AnswerStats> {
  const attempts = await database.learningAttempts
    .where('localDate')
    .aboveOrEqual(since)
    .filter((attempt) => attempt.deletedAt === null)
    .toArray();
  return {
    answered: attempts.length,
    correct: attempts.filter((attempt) => attempt.correct).length,
  };
}
