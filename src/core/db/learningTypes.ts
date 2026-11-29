import type { LocalDate } from '@/core/lib/dates';
import type { BaseRecord } from './types';

/*
 * Daily Learning progress records. The lessons and questions themselves are
 * bundled content (src/features/learning/content), never stored here, so a
 * content update can't overwrite progress. Topics and questions are referred
 * to by their stable string ids.
 */

/** A lesson finished (quiz done) on a day. Several on one day are allowed. */
export interface LearningCompletionRecord extends BaseRecord {
  topicId: string;
  localDate: LocalDate;
  completedAt: number;
  correct: number;
  total: number;
}

export const LEARNING_MODES = ['lesson', 'review'] as const;
export type LearningMode = (typeof LEARNING_MODES)[number];

/** One answer to one question. */
export interface LearningAttemptRecord extends BaseRecord {
  questionId: string;
  topicId: string;
  localDate: LocalDate;
  answeredAt: number;
  /** Index of the option chosen. */
  choice: number;
  correct: boolean;
  mode: LearningMode;
}

/**
 * Spaced-review state of a question (Leitner boxes). The id is the question id,
 * so each question has exactly one record.
 */
export interface LearningReviewRecord extends BaseRecord {
  questionId: string;
  topicId: string;
  /** 1 (just learned or got wrong) … 5 (well known). */
  box: number;
  /** The day it's next due. */
  dueOn: LocalDate;
  lastAnsweredAt: number;
}
