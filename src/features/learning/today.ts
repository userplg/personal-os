import type { LearningCompletionRecord } from '@/core/db';
import type { LocalDate } from '@/core/lib/dates';
import type { TodaySummary } from '@/core/lib/today';
import { useCompletions, useDueReviews, usePack } from './data/hooks';
import { computeStreak, pickTodaysTopic, type ContentPack } from './domain';

/** The learning card on Home: today's lesson, the streak and reviews due. */
export function summariseLearningToday(
  pack: ContentPack | null,
  completions: readonly LearningCompletionRecord[],
  dueCount: number,
  today: LocalDate,
): TodaySummary {
  const topic = pack ? pickTodaysTopic(pack.topics, completions, today) : null;
  if (!pack || !topic) {
    return {
      headline: pack ? 'No lessons yet' : "Lessons couldn't load",
      detail: pack ? null : 'Connect to the internet once so they can download.',
      to: '/learn',
      action: 'Open',
    };
  }

  const streak = computeStreak(
    completions.map((c) => c.localDate),
    today,
  );
  const done = completions.find((c) => c.localDate === today && c.topicId === topic.id);
  const lines = [
    { label: 'Streak', value: `${streak.current} ${streak.current === 1 ? 'day' : 'days'}` },
    {
      label: 'Reviews',
      value: dueCount === 0 ? 'None due' : `${dueCount} due`,
    },
  ];

  if (done) {
    return {
      headline: "Today's lesson is done",
      detail: `${topic.title} · ${done.correct}/${done.total}`,
      lines,
      to: dueCount > 0 ? '/learn/review' : '/learn',
      action: dueCount > 0 ? 'Review' : 'Open',
    };
  }
  return {
    headline: topic.title,
    detail: `Lesson ${pack.topics.indexOf(topic) + 1} of ${pack.topics.length} · about 5 min`,
    lines,
    to: `/learn/topics/${topic.id}`,
    action: 'Start',
  };
}

/** Live version of {@link summariseLearningToday}; undefined while loading. */
export function useLearningToday(today: LocalDate): TodaySummary | undefined {
  const pack = usePack();
  const completions = useCompletions();
  const due = useDueReviews(today);
  if (pack === undefined || !completions || !due) return undefined;
  return summariseLearningToday(pack, completions, due.length, today);
}
