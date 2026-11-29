import type { QuestionType } from './domain';

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  mcq: 'Question',
  predict_output: 'Predict the output',
  spot_bug: 'Spot the bug',
};

/** Questions per review session, so a backlog never turns into a chore. */
export const REVIEW_SESSION_SIZE = 10;
