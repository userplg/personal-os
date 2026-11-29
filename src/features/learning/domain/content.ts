/*
 * Shape of bundled learning content. A pack is a track of topics (lessons);
 * each topic has a short lesson and a few questions. Ids are permanent: progress
 * is stored against them, so never rename or reuse one.
 */

export const QUESTION_TYPES = ['mcq', 'predict_output', 'spot_bug'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export interface Question {
  /** Permanent id, `<topicId>-<n>`. */
  id: string;
  type: QuestionType;
  prompt: string;
  /** Java code shown with the question, if any. */
  code?: string;
  options: string[];
  /** Index into `options` of the right answer. */
  answer: number;
  /** Shown after answering, right or wrong. */
  explanation: string;
}

export interface Topic {
  /** Permanent id, e.g. `java-records`. */
  id: string;
  title: string;
  /** One line shown in lists. */
  summary: string;
  /**
   * The lesson in a small Markdown subset: paragraphs, `- ` bullet lists,
   * ```java code fences, `inline code` and **bold**.
   */
  body: string;
  questions: Question[];
}

export interface ContentPack {
  id: string;
  title: string;
  /** Bumped when lessons are added or edited. */
  version: number;
  topics: Topic[];
}
