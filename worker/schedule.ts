/**
 * When the daily learning reminder goes off: 9am, then every 2 hours until 9pm,
 * UK time (it follows the clock change), until that day's lesson is done.
 * The cron fires every hour on the hour (UTC); these decide whether to send.
 */

export const REMINDER_TIME_ZONE = 'Europe/London';
export const REMINDER_HOURS: readonly number[] = [9, 11, 13, 15, 17, 19, 21];

/** The UK calendar day (`YYYY-MM-DD`) and hour (0–23) at `instant`. */
export function ukClock(instant: number): { date: string; hour: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: REMINDER_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) };
}

/** Whether a reminder is due at `instant`, given the days the lesson was done. */
export function reminderDue(instant: number, isDone: (date: string) => boolean): boolean {
  const { date, hour } = ukClock(instant);
  return REMINDER_HOURS.includes(hour) && !isDone(date);
}

const MESSAGES = [
  "Time for today's code lesson. A few minutes keeps the streak going.",
  "Today's lesson is still waiting. Five minutes is enough.",
  'Your code lesson is still open for today.',
  "Still time for today's lesson. Keep the streak alive.",
] as const;

/** The reminder text: a little different each time so it doesn't go stale. */
export function reminderMessage(hour: number): {
  title: string;
  body: string;
  url: string;
  tag: string;
} {
  const index = Math.max(0, REMINDER_HOURS.indexOf(hour));
  const last = index === REMINDER_HOURS.length - 1;
  return {
    title: last ? 'Last call for today' : 'Daily code lesson',
    body: last
      ? "Last reminder today: there's still time for your lesson."
      : MESSAGES[index % MESSAGES.length]!,
    url: '/learn',
    tag: 'daily-learning',
  };
}
