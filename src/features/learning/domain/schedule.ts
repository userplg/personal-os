import { addDays, type LocalDate } from '@/core/lib/dates';
import type { Topic } from './content';

/**
 * Today's lesson: the one already finished today if there is one, otherwise the
 * first lesson not yet finished. Once every lesson is done, the one finished
 * longest ago comes round again.
 */
export function pickTodaysTopic(
  topics: readonly Topic[],
  completions: readonly { topicId: string; localDate: LocalDate; completedAt: number }[],
  today: LocalDate,
): Topic | null {
  if (topics.length === 0) return null;
  const byId = new Map(topics.map((topic) => [topic.id, topic]));
  const doneToday = completions
    .filter((c) => c.localDate === today && byId.has(c.topicId))
    .sort((a, b) => a.completedAt - b.completedAt)[0];
  if (doneToday) return byId.get(doneToday.topicId)!;

  const lastDone = new Map<string, number>();
  for (const c of completions) {
    lastDone.set(c.topicId, Math.max(lastDone.get(c.topicId) ?? 0, c.completedAt));
  }
  const fresh = topics.find((topic) => !lastDone.has(topic.id));
  if (fresh) return fresh;
  return [...topics].sort((a, b) => lastDone.get(a.id)! - lastDone.get(b.id)!)[0]!;
}

export interface Streak {
  /** Days in a row up to today (or up to yesterday, if today isn't done yet). */
  current: number;
  best: number;
  doneToday: boolean;
}

/** Streak of days with at least one lesson finished. A missed day resets it. */
export function computeStreak(dates: readonly LocalDate[], today: LocalDate): Streak {
  const days = new Set(dates);
  const doneToday = days.has(today);

  let current = 0;
  let cursor = doneToday ? today : addDays(today, -1);
  while (days.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }

  let best = 0;
  let run = 0;
  let previous: LocalDate | null = null;
  for (const day of [...days].sort()) {
    run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return { current, best: Math.max(best, current), doneToday };
}

/** Days until a question is due again, by Leitner box (1–5). */
export const REVIEW_INTERVALS: Record<number, number> = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 };
export const MAX_BOX = 5;

/**
 * Next spaced-review state after an answer. Right moves the question up a box
 * (seen less often); wrong sends it back to box 1 (tomorrow). A question's
 * first answer starts it in box 1 if wrong, box 2 if right.
 */
export function nextReview(
  currentBox: number | null,
  correct: boolean,
  today: LocalDate,
): { box: number; dueOn: LocalDate } {
  const box = !correct ? 1 : currentBox === null ? 2 : Math.min(MAX_BOX, currentBox + 1);
  return { box, dueOn: addDays(today, REVIEW_INTERVALS[box]!) };
}
